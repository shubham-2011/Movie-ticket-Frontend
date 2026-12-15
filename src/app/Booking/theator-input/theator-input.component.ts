import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { AppLocation, MapSelection, SaveTheaterRequest, Theater } from '../../models/models';
import { GoogleMapPickerComponent } from '../../components/google-map-picker/google-map-picker.component';
import { LocationService } from '../../services/location.service';
import { TheaterService } from '../../services/theater.service';

@Component({
  selector: 'app-theator-input',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, GoogleMapPickerComponent],
  templateUrl: './theator-input.component.html',
  styleUrl: './theator-input.component.css'
})
export class TheatorInputComponent implements OnInit {
  theaters: Theater[] = [];
  locationList: AppLocation[] = [];
  theaterForm: FormGroup;
  searchTerm = '';
  editingId: number | null = null;
  confirmDeleteId: number | null = null;
  isLoading = false;
  isLoadingLocations = false;
  isSaving = false;
  loadError = '';
  locationLoadError = '';
  formError = '';
  citySelectionMessage = '';

  constructor(
    private readonly theaterService: TheaterService,
    private readonly locationService: LocationService,
    private readonly formBuilder: FormBuilder
  ) {
    this.theaterForm = this.formBuilder.group({
      name: ['', [Validators.required, Validators.maxLength(150)]],
      locationId: [null, [Validators.required, Validators.min(1)]],
      formattedAddress: ['', [Validators.required, Validators.maxLength(500)]],
      locality: ['', Validators.maxLength(120)],
      postalCode: ['', Validators.maxLength(15)],
      googlePlaceId: [''],
      lat: [null, [Validators.min(-90), Validators.max(90)]],
      lng: [null, [Validators.min(-180), Validators.max(180)]]
    });
  }

  ngOnInit(): void {
    this.loadLocations();
    this.loadTheaters();
  }

  get filteredTheaters(): Theater[] {
    const query = this.searchTerm.trim().toLocaleLowerCase();
    if (!query) return this.theaters;

    return this.theaters.filter(theater =>
      `${theater.name} ${theater.formattedAddress ?? ''} ${theater.locality ?? ''} ${theater.location?.city ?? ''}`
        .toLocaleLowerCase()
        .includes(query)
    );
  }

  loadLocations(): void {
    this.isLoadingLocations = true;
    this.locationLoadError = '';
    this.locationService.getAll().subscribe({
      next: locations => {
        this.locationList = locations;
        this.isLoadingLocations = false;
      },
      error: () => {
        this.locationLoadError = 'Could not load cities. Try again.';
        this.isLoadingLocations = false;
      }
    });
  }

  loadTheaters(): void {
    this.isLoading = true;
    this.loadError = '';
    this.theaterService.getAll().subscribe({
      next: theaters => {
        this.theaters = theaters;
        this.isLoading = false;
      },
      error: () => {
        this.loadError = 'Could not load theaters. Try again.';
        this.isLoading = false;
      }
    });
  }

  useMapSelection(selection: MapSelection): void {
    this.citySelectionMessage = '';
    this.theaterForm.patchValue({
      formattedAddress: selection.formattedAddress || this.theaterForm.controls['formattedAddress'].value,
      locality: selection.locality || this.theaterForm.controls['locality'].value,
      postalCode: selection.postalCode || this.theaterForm.controls['postalCode'].value,
      googlePlaceId: selection.placeId,
      lat: selection.lat,
      lng: selection.lng
    });

    if (!selection.city || !selection.state) return;

    const selectedCity = this.locationList.find(location =>
      this.normalize(location.city) === this.normalize(selection.city)
      && this.normalize(location.state) === this.normalize(selection.state)
      && this.normalize(location.countryCode) === this.normalize(selection.countryCode)
    );

    if (selectedCity) {
      this.theaterForm.controls['locationId'].setValue(selectedCity.id);
    } else {
      this.citySelectionMessage = `${selection.city}, ${selection.state} is not in the city list. Add it under Locations, then select it here.`;
    }
  }

  submit(): void {
    this.formError = '';
    if (this.theaterForm.invalid) {
      this.theaterForm.markAllAsTouched();
      return;
    }

    const values = this.theaterForm.getRawValue();
    const request: SaveTheaterRequest = {
      name: String(values.name).trim(),
      locationId: Number(values.locationId),
      formattedAddress: String(values.formattedAddress).trim(),
      locality: this.optionalText(values.locality),
      postalCode: this.optionalText(values.postalCode),
      googlePlaceId: this.optionalText(values.googlePlaceId),
      lat: values.lat === '' || values.lat === null ? null : Number(values.lat),
      lng: values.lng === '' || values.lng === null ? null : Number(values.lng)
    };

    if ((request.lat === null) !== (request.lng === null)) {
      this.formError = 'Enter both coordinates, or leave both empty.';
      return;
    }

    this.isSaving = true;
    const request$ = this.editingId === null
      ? this.theaterService.create(request)
      : this.theaterService.update(this.editingId, request);

    request$.subscribe({
      next: () => {
        this.isSaving = false;
        this.clearForm();
        this.loadTheaters();
      },
      error: error => {
        this.isSaving = false;
        this.formError = error.status === 409
          ? 'This Google place is already linked to another theater.'
          : error.status === 400
            ? 'Check the city, address, and coordinate fields.'
            : 'Could not save this theater. Try again.';
      }
    });
  }

  edit(theater: Theater): void {
    this.editingId = theater.id;
    this.confirmDeleteId = null;
    this.formError = '';
    this.citySelectionMessage = '';
    this.theaterForm.setValue({
      name: theater.name,
      locationId: theater.locationId ?? theater.location?.id ?? null,
      formattedAddress: theater.formattedAddress ?? '',
      locality: theater.locality ?? '',
      postalCode: theater.postalCode ?? '',
      googlePlaceId: theater.googlePlaceId ?? '',
      lat: theater.lat ?? null,
      lng: theater.lng ?? null
    });
  }

  clearForm(): void {
    this.theaterForm.reset({
      name: '',
      locationId: null,
      formattedAddress: '',
      locality: '',
      postalCode: '',
      googlePlaceId: '',
      lat: null,
      lng: null
    });
    this.editingId = null;
    this.formError = '';
    this.citySelectionMessage = '';
  }

  requestDelete(id: number): void {
    this.confirmDeleteId = id;
  }

  cancelDelete(): void {
    this.confirmDeleteId = null;
  }

  delete(id: number): void {
    this.formError = '';
    this.theaterService.delete(id).subscribe({
      next: () => {
        this.confirmDeleteId = null;
        this.loadTheaters();
      },
      error: error => {
        this.confirmDeleteId = null;
        this.formError = error.status === 409
          ? 'This theater has screens. Remove or move them before deleting it.'
          : 'Could not delete this theater. Try again.';
      }
    });
  }

  private normalize(value: string | null | undefined): string {
    return (value ?? '').trim().toLocaleLowerCase();
  }

  private optionalText(value: unknown): string | null {
    const normalized = String(value ?? '').trim();
    return normalized || null;
  }
}
