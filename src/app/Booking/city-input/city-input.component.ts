import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { AppLocation, SaveLocationRequest } from '../../models/models';
import { LocationService } from '../../services/location.service';

@Component({
  selector: 'app-city-input',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './city-input.component.html',
  styleUrl: './city-input.component.css'
})
export class CityInputComponent implements OnInit {
  locations: AppLocation[] = [];
  cityForm: FormGroup;
  searchTerm = '';
  editingId: number | null = null;
  confirmDeleteId: number | null = null;
  isLoading = false;
  isSaving = false;
  loadError = '';
  formError = '';

  constructor(
    private readonly service: LocationService,
    private readonly formBuilder: FormBuilder
  ) {
    this.cityForm = this.formBuilder.nonNullable.group({
      city: ['', [Validators.required, Validators.maxLength(100)]],
      state: ['', [Validators.required, Validators.maxLength(100)]],
      countryCode: ['IN', [Validators.required, Validators.pattern(/^[A-Za-z]{2}$/)]]
    });
  }

  ngOnInit(): void {
    this.loadData();
  }

  get filteredLocations(): AppLocation[] {
    const query = this.searchTerm.trim().toLocaleLowerCase();
    if (!query) return this.locations;

    return this.locations.filter(location =>
      `${location.city} ${location.state} ${location.countryCode}`.toLocaleLowerCase().includes(query)
    );
  }

  loadData(): void {
    this.isLoading = true;
    this.loadError = '';
    this.service.getAll().subscribe({
      next: locations => {
        this.locations = locations;
        this.isLoading = false;
      },
      error: () => {
        this.loadError = 'Could not load cities. Try again.';
        this.isLoading = false;
      }
    });
  }

  submit(): void {
    this.formError = '';
    if (this.cityForm.invalid) {
      this.cityForm.markAllAsTouched();
      return;
    }

    const values = this.cityForm.getRawValue();
    const request: SaveLocationRequest = {
      city: values.city.trim(),
      state: values.state.trim(),
      countryCode: values.countryCode.trim().toUpperCase()
    };

    this.isSaving = true;
    const request$ = this.editingId === null
      ? this.service.create(request)
      : this.service.update(this.editingId, request);

    request$.subscribe({
      next: () => {
        this.isSaving = false;
        this.clearForm();
        this.loadData();
      },
      error: error => {
        this.isSaving = false;
        this.formError = error.status === 409
          ? 'This city already exists for that state and country.'
          : 'Could not save this city. Check the fields and try again.';
      }
    });
  }

  edit(location: AppLocation): void {
    this.editingId = location.id;
    this.confirmDeleteId = null;
    this.formError = '';
    this.cityForm.setValue({
      city: location.city,
      state: location.state,
      countryCode: location.countryCode || 'IN'
    });
  }

  clearForm(): void {
    this.cityForm.reset({ city: '', state: '', countryCode: 'IN' });
    this.editingId = null;
    this.formError = '';
  }

  requestDelete(id: number): void {
    this.confirmDeleteId = id;
  }

  cancelDelete(): void {
    this.confirmDeleteId = null;
  }

  delete(id: number): void {
    this.formError = '';
    this.service.delete(id).subscribe({
      next: () => {
        this.confirmDeleteId = null;
        this.loadData();
      },
      error: error => {
        this.confirmDeleteId = null;
        this.formError = error.status === 409
          ? 'This city has theaters. Move them before deleting the city.'
          : 'Could not delete this city. Try again.';
      }
    });
  }
}
