import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AppLocation, MapSelection } from '../../models/models';
import { GoogleMapsLoaderService } from '../../services/google-maps-loader.service';
import { LocationService } from '../../services/location.service';
import { TheaterService } from '../../services/theater.service';
import { TheatorInputComponent } from './theator-input.component';

describe('TheatorInputComponent', () => {
  let component: TheatorInputComponent;
  let fixture: ComponentFixture<TheatorInputComponent>;
  let locationService: jasmine.SpyObj<LocationService>;

  beforeEach(async () => {
    const theaterService = jasmine.createSpyObj<TheaterService>(
      'TheaterService',
      ['getAll', 'create', 'update', 'delete']
    );
    locationService = jasmine.createSpyObj<LocationService>(
      'LocationService',
      ['getAll', 'create', 'update', 'delete']
    );
    theaterService.getAll.and.returnValue(of([]));
    locationService.getAll.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [TheatorInputComponent],
      providers: [
        { provide: TheaterService, useValue: theaterService },
        { provide: LocationService, useValue: locationService },
        { provide: GoogleMapsLoaderService, useValue: { load: () => new Promise<void>(() => {}) } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(TheatorInputComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('uses the selected map address and matches its city', () => {
    const city: AppLocation = {
      id: 8,
      city: 'Pune',
      state: 'Maharashtra',
      countryCode: 'IN'
    };
    component.locationList = [city];
    const selection: MapSelection = {
      lat: 18.5,
      lng: 73.8,
      formattedAddress: 'Viman Nagar, Pune, Maharashtra, India',
      city: 'Pune',
      state: 'Maharashtra',
      countryCode: 'IN',
      locality: 'Viman Nagar',
      postalCode: '411014',
      placeId: 'place-1'
    };

    component.useMapSelection(selection);

    expect(component.theaterForm.value).toEqual(jasmine.objectContaining({
      locationId: city.id,
      formattedAddress: selection.formattedAddress,
      locality: selection.locality,
      postalCode: selection.postalCode,
      googlePlaceId: selection.placeId,
      lat: selection.lat,
      lng: selection.lng
    }));
  });
});
