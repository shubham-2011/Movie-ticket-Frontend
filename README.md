# MovieTicket

This project was generated with [Angular CLI](https://github.com/angular/angular-cli) version 18.0.4.

## Development server

Run `ng serve` for a dev server. Navigate to `http://localhost:4200/`. The application will automatically reload if you change any of the source files.

## Code scaffolding

Run `ng generate component component-name` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module`.

## Build

Run `ng build` to build the project. The build artifacts will be stored in the `dist/` directory.

## Running unit tests

Run `ng test` to execute the unit tests via [Karma](https://karma-runner.github.io).

## Running end-to-end tests

Run `ng e2e` to execute the end-to-end tests via a platform of your choice. To use this command, you need to first add a package that implements end-to-end testing capabilities.

## City and theater locations

Locations are shared city/state records. Theaters own their full address, locality,
postal code, and exact coordinates, so several theaters can be registered in the
same city or area. The Theater form can use the Maps JavaScript API and Geocoding
API to fill these details, but manual address and coordinate entry still works
when the map is unavailable.

1. Enable both APIs in Google Cloud and restrict the browser key to your app's allowed HTTP referrers.
2. Copy `public/runtime-config.example.json` to `public/runtime-config.json`.
3. Add the key to `googleMapsApiKey` in `public/runtime-config.json`.

The runtime config is git-ignored. Do not commit the key.

## Further help

To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
# Movie-ticket-Frontend
