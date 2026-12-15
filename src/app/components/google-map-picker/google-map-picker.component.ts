import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MapSelection } from '../../models/models';
import { GoogleMapsLoaderService } from '../../services/google-maps-loader.service';

@Component({
  selector: 'app-google-map-picker',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './google-map-picker.component.html',
  styleUrl: './google-map-picker.component.css'
})
export class GoogleMapPickerComponent implements AfterViewInit, OnChanges {
  @Input() latitude: number | null | undefined;
  @Input() longitude: number | null | undefined;
  @Output() selected = new EventEmitter<MapSelection>();
  @ViewChild('mapHost') mapHost!: ElementRef<HTMLDivElement>;

  searchQuery = '';
  isLoading = true;
  isSearching = false;
  mapError = '';
  actionMessage = '';

  private map?: google.maps.Map;
  private marker?: google.maps.Marker;
  private geocoder?: google.maps.Geocoder;
  private readonly defaultCenter: google.maps.LatLngLiteral = { lat: 20.5937, lng: 78.9629 };

  constructor(private mapsLoader: GoogleMapsLoaderService) {}

  ngAfterViewInit(): void {
    this.mapsLoader.load()
      .then(() => this.createMap())
      .catch((error: unknown) => {
        console.error('Google Maps unavailable', error);
        this.mapError = 'Map preview unavailable. Enter the venue details manually.';
        this.isLoading = false;
      });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['latitude'] || changes['longitude']) && this.map && this.marker) {
      this.syncMarker();
    }
  }

  searchAddress(): void {
    const query = this.searchQuery.trim();
    if (!query) {
      this.actionMessage = 'Enter a place or address to search.';
      return;
    }

    const geocoder = this.geocoder;
    const map = this.map;
    const marker = this.marker;
    if (!geocoder || !map || !marker) {
      this.actionMessage = 'The map is not ready yet.';
      return;
    }

    this.actionMessage = '';
    this.isSearching = true;

    geocoder.geocode({ address: query })
      .then(({ results }) => {
        const result = results[0];
        if (!result) {
          this.actionMessage = 'No place found. Try a more specific address.';
          return;
        }

        const position = result.geometry.location;
        map.setCenter(position);
        map.setZoom(15);
        marker.setPosition(position);
        this.searchQuery = result.formatted_address;
        this.emitSelection(position, result);
      })
      .catch((error: unknown) => {
        this.actionMessage = error instanceof Error
          ? `Place search failed: ${error.message}`
          : 'Place search failed. Check your connection and try again.';
      })
      .finally(() => this.isSearching = false);
  }

  private createMap(): void {
    const position = this.getInputPosition() ?? this.defaultCenter;
    this.map = new google.maps.Map(this.mapHost.nativeElement, {
      center: position,
      zoom: this.getInputPosition() ? 14 : 5,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false
    });
    this.geocoder = new google.maps.Geocoder();
    this.marker = new google.maps.Marker({
      map: this.map,
      position,
      draggable: true
    });

    this.map.addListener('click', (event: google.maps.MapMouseEvent) => {
      if (event.latLng) {
        this.selectPosition(event.latLng);
      }
    });
    this.marker.addListener('dragend', (event: google.maps.MapMouseEvent) => {
      if (event.latLng) {
        this.selectPosition(event.latLng);
      }
    });

    this.isLoading = false;
  }

  private selectPosition(position: google.maps.LatLng): void {
    this.marker?.setPosition(position);
    this.map?.panTo(position);
    this.actionMessage = '';
    this.isSearching = true;

    this.geocoder?.geocode({ location: position })
      .then(({ results }) => {
        const result = results[0];
        this.searchQuery = result?.formatted_address ?? '';
        this.emitSelection(position, result);
      })
      .catch(() => {
        this.actionMessage = 'Pin saved, but address lookup failed. You can still save the coordinates.';
        this.emitSelection(position);
      })
      .finally(() => this.isSearching = false);
  }

  private syncMarker(): void {
    const position = this.getInputPosition() ?? this.defaultCenter;
    this.marker?.setPosition(position);
    this.map?.setCenter(position);
    this.map?.setZoom(this.getInputPosition() ? 14 : 5);
  }

  private getInputPosition(): google.maps.LatLngLiteral | null {
    if (typeof this.latitude !== 'number' || typeof this.longitude !== 'number') {
      return null;
    }

    return { lat: this.latitude, lng: this.longitude };
  }

  private emitSelection(position: google.maps.LatLng, result?: google.maps.GeocoderResult): void {
    const getAddressPart = (type: string): string =>
      result?.address_components.find(part => part.types.includes(type))?.long_name ?? '';

    const city = getAddressPart('locality')
      || getAddressPart('postal_town')
      || getAddressPart('administrative_area_level_2');
    const countryCode = result?.address_components
      .find(part => part.types.includes('country'))
      ?.short_name ?? '';

    this.selected.emit({
      lat: position.lat(),
      lng: position.lng(),
      formattedAddress: result?.formatted_address ?? '',
      city,
      state: getAddressPart('administrative_area_level_1'),
      countryCode,
      locality: getAddressPart('sublocality_level_1')
        || getAddressPart('sublocality')
        || getAddressPart('neighborhood'),
      postalCode: getAddressPart('postal_code'),
      placeId: result?.place_id ?? ''
    });
  }
}
