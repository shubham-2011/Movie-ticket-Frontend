import { Injectable } from '@angular/core';

interface GoogleMapsRuntimeConfig {
  googleMapsApiKey: string;
}

@Injectable({ providedIn: 'root' })
export class GoogleMapsLoaderService {
  private loadPromise: Promise<void> | null = null;

  load(): Promise<void> {
    if (typeof google !== 'undefined' && google.maps) {
      return Promise.resolve();
    }

    if (!this.loadPromise) {
      this.loadPromise = this.loadScript().catch((error: unknown) => {
        this.loadPromise = null;
        throw error;
      });
    }

    return this.loadPromise;
  }

  private async loadScript(): Promise<void> {
    let response: Response;

    try {
      response = await fetch('runtime-config.json');
    } catch {
      throw new Error('Could not load Google Maps settings. Check the app configuration file.');
    }

    if (!response.ok) {
      throw new Error(
        'Google Maps is not configured. Copy public/runtime-config.example.json to public/runtime-config.json and add your restricted API key.'
      );
    }

    const config: unknown = await response.json();
    if (!this.isRuntimeConfig(config) || !config.googleMapsApiKey.trim()) {
      throw new Error(
        'Google Maps API key is missing. Add it to public/runtime-config.json.'
      );
    }

    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.async = true;
      script.defer = true;
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(config.googleMapsApiKey)}&v=weekly`;
      script.addEventListener('load', () => resolve(), { once: true });
      script.addEventListener(
        'error',
        () => reject(new Error('Google Maps could not be loaded. Check the API key and enabled APIs.')),
        { once: true }
      );
      document.head.appendChild(script);
    });

    if (typeof google === 'undefined' || !google.maps) {
      throw new Error('Google Maps loaded without its API. Check the API key and enabled APIs.');
    }
  }

  private isRuntimeConfig(value: unknown): value is GoogleMapsRuntimeConfig {
    return typeof value === 'object'
      && value !== null
      && 'googleMapsApiKey' in value
      && typeof value.googleMapsApiKey === 'string';
  }
}
