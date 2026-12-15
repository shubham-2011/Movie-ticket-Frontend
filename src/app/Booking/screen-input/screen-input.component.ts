import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { Screen, SaveScreenRequest, Theater } from '../../models/models';
import { ScreenService } from '../../services/screen.service';
import { TheaterService } from '../../services/theater.service';

@Component({
  selector: 'app-screen-input',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './screen-input.component.html',
  styleUrl: './screen-input.component.css'
})
export class ScreenInputComponent implements OnInit {
  screenForm: FormGroup;
  screens: Screen[] = [];
  theaters: Theater[] = [];
  isEditMode = false;
  selectedId: number | null = null;
  filterState = '';
  filterCity = '';
  filterTheaterId: number | null = null;
  searchTerm = '';
  confirmDeleteId: number | null = null;
  isLoadingScreens = false;
  isLoadingTheaters = false;
  isSaving = false;
  loadError = '';
  theaterLoadError = '';
  formError = '';

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly screenService: ScreenService,
    private readonly theaterService: TheaterService
  ) {
    this.screenForm = this.formBuilder.group({
      name: ['', [Validators.required, Validators.maxLength(100)]],
      capacity: [null, [Validators.required, Validators.min(1)]],
      screenType: ['2D', [Validators.required, Validators.maxLength(40)]],
      theaterId: [null, [Validators.required, Validators.min(1)]]
    });
  }

  ngOnInit(): void {
    this.loadScreens();
    this.loadTheaters();
  }

  get uniqueStates(): string[] {
    return this.unique(this.theaters.map(theater => theater.location?.state));
  }

  get availableCities(): string[] {
    const theaters = this.filterState
      ? this.theaters.filter(theater => this.normalize(theater.location?.state) === this.normalize(this.filterState))
      : this.theaters;
    return this.unique(theaters.map(theater => theater.location?.city));
  }

  get availableTheaters(): Theater[] {
    return this.theaters.filter(theater => {
      const stateMatches = !this.filterState
        || this.normalize(theater.location?.state) === this.normalize(this.filterState);
      const cityMatches = !this.filterCity
        || this.normalize(theater.location?.city) === this.normalize(this.filterCity);
      return stateMatches && cityMatches;
    });
  }

  get filteredScreens(): Screen[] {
    const query = this.searchTerm.trim().toLocaleLowerCase();
    return this.screens.filter(screen => {
      const stateMatches = !this.filterState
        || this.normalize(screen.state) === this.normalize(this.filterState);
      const cityMatches = !this.filterCity
        || this.normalize(screen.city) === this.normalize(this.filterCity);
      const theaterMatches = this.filterTheaterId === null
        || screen.theaterId === this.filterTheaterId;
      const queryMatches = !query
        || `${screen.name} ${screen.theaterName ?? ''} ${screen.city ?? ''}`.toLocaleLowerCase().includes(query);
      return stateMatches && cityMatches && theaterMatches && queryMatches;
    });
  }

  loadScreens(): void {
    this.isLoadingScreens = true;
    this.loadError = '';
    this.screenService.getAll().subscribe({
      next: screens => {
        this.screens = screens;
        this.isLoadingScreens = false;
      },
      error: () => {
        this.loadError = 'Could not load screens. Try again.';
        this.isLoadingScreens = false;
      }
    });
  }

  loadTheaters(): void {
    this.isLoadingTheaters = true;
    this.theaterLoadError = '';
    this.theaterService.getAll().subscribe({
      next: theaters => {
        this.theaters = theaters;
        this.isLoadingTheaters = false;
      },
      error: () => {
        this.theaterLoadError = 'Could not load theaters. Try again.';
        this.isLoadingTheaters = false;
      }
    });
  }

  onStateChange(): void {
    this.filterCity = '';
    this.filterTheaterId = null;
  }

  onCityChange(): void {
    this.filterTheaterId = null;
  }

  onSubmit(): void {
    this.formError = '';
    if (this.screenForm.invalid) {
      this.screenForm.markAllAsTouched();
      return;
    }

    const values = this.screenForm.getRawValue();
    const request: SaveScreenRequest = {
      name: String(values.name).trim(),
      capacity: Number(values.capacity),
      screenType: String(values.screenType).trim(),
      theaterId: Number(values.theaterId)
    };

    this.isSaving = true;
    const request$ = this.isEditMode && this.selectedId !== null
      ? this.screenService.update(this.selectedId, request)
      : this.screenService.create(request);

    request$.subscribe({
      next: () => {
        this.isSaving = false;
        this.resetForm();
        this.loadScreens();
      },
      error: error => {
        this.isSaving = false;
        const detail = typeof error.error === 'string'
          ? error.error
          : error.error?.detail;
        this.formError = error.status === 409
          ? detail || 'This screen conflicts with existing data.'
          : error.status === 400
            ? detail || 'Choose a valid theater and check the screen fields.'
            : error.status === 401 || error.status === 403
              ? 'Your admin session may have expired. Sign in again and retry.'
              : error.status === 0
                ? 'Could not reach the server. Check that the backend is running.'
                : `Could not save this screen${error.status ? ` (HTTP ${error.status})` : ''}. Try again.`;
      }
    });
  }

  editScreen(screen: Screen): void {
    this.isEditMode = true;
    this.selectedId = screen.id;
    this.confirmDeleteId = null;
    this.formError = '';
    this.screenForm.setValue({
      name: screen.name,
      capacity: screen.capacity,
      screenType: screen.screenType || '2D',
      theaterId: screen.theaterId
    });
  }

  requestDelete(id: number): void {
    this.confirmDeleteId = id;
  }

  cancelDelete(): void {
    this.confirmDeleteId = null;
  }

  deleteScreen(id: number): void {
    this.formError = '';
    this.screenService.delete(id).subscribe({
      next: () => {
        this.confirmDeleteId = null;
        this.loadScreens();
      },
      error: error => {
        this.confirmDeleteId = null;
        this.formError = error.status === 409
          ? 'This screen has seats or scheduled shows. Remove them before deleting it.'
          : 'Could not delete this screen. Try again.';
      }
    });
  }

  resetForm(): void {
    this.screenForm.reset({
      name: '',
      capacity: null,
      screenType: '2D',
      theaterId: null
    });
    this.isEditMode = false;
    this.selectedId = null;
    this.formError = '';
  }

  private unique(values: Array<string | null | undefined>): string[] {
    const result = new Map<string, string>();
    for (const value of values) {
      const normalized = this.normalize(value);
      if (normalized && !result.has(normalized)) result.set(normalized, value!.trim());
    }
    return [...result.values()].sort((left, right) => left.localeCompare(right));
  }

  private normalize(value: string | null | undefined): string {
    return (value ?? '').trim().toLocaleLowerCase();
  }
}
