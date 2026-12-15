import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpTestingController: HttpTestingController;
  let authService: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()
      ]
    });

    http = TestBed.inject(HttpClient);
    httpTestingController = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    authService.saveUser({ token: 'test-token', role: 'admin' });
  });

  afterEach(() => {
    httpTestingController.verify();
    authService.logout();
  });

  it('adds the bearer token to requests sent to the local API', () => {
    http.get('http://localhost:5002/api/AdminControllers').subscribe();

    const request = httpTestingController.expectOne('http://localhost:5002/api/AdminControllers');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush([]);
  });

  it('does not send the bearer token to external services', () => {
    http.get('https://nominatim.openstreetmap.org/search').subscribe();

    const request = httpTestingController.expectOne('https://nominatim.openstreetmap.org/search');
    expect(request.request.headers.has('Authorization')).toBeFalse();
    request.flush([]);
  });
});
