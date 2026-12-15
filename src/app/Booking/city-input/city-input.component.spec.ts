import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { LocationService } from '../../services/location.service';
import { CityInputComponent } from './city-input.component';

describe('CityInputComponent', () => {
  let component: CityInputComponent;
  let fixture: ComponentFixture<CityInputComponent>;
  let locationService: jasmine.SpyObj<LocationService>;

  beforeEach(async () => {
    locationService = jasmine.createSpyObj<LocationService>(
      'LocationService',
      ['getAll', 'create', 'update', 'delete']
    );
    locationService.getAll.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [CityInputComponent],
      providers: [{ provide: LocationService, useValue: locationService }]
    }).compileComponents();

    fixture = TestBed.createComponent(CityInputComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows a useful message when a duplicate city is rejected', () => {
    locationService.create.and.returnValue(throwError(() => ({ status: 409 })));
    component.cityForm.setValue({ city: 'Pune', state: 'Maharashtra', countryCode: 'IN' });

    component.submit();

    expect(component.formError).toContain('already exists');
  });
});
