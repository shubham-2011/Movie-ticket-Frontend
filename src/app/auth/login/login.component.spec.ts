import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { throwError } from 'rxjs';
import { LoginComponent } from './login.component';
import { AdminService } from '../../services/admin.service';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let adminService: jasmine.SpyObj<AdminService>;
  let userService: jasmine.SpyObj<UserService>;

  beforeEach(async () => {
    adminService = jasmine.createSpyObj<AdminService>('AdminService', ['login']);
    userService = jasmine.createSpyObj<UserService>('UserService', ['login']);

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        { provide: AdminService, useValue: adminService },
        { provide: UserService, useValue: userService },
        { provide: AuthService, useValue: jasmine.createSpyObj<AuthService>('AuthService', ['saveUser']) },
        provideRouter([])
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('explains when the backend cannot be reached', () => {
    userService.login.and.returnValue(throwError(() => new HttpErrorResponse({ status: 0 })));
    spyOn(window, 'alert');

    component.login();

    expect(window.alert).toHaveBeenCalledWith(
      'Cannot reach the server. Please make sure the backend is running.'
    );
  });

  it('includes the selected account type when credentials are rejected', () => {
    userService.login.and.returnValue(throwError(() => new HttpErrorResponse({ status: 401 })));
    spyOn(window, 'alert');

    component.login();

    expect(window.alert).toHaveBeenCalledWith(
      'Invalid credentials for the selected user account. Check your email, password, and account type.'
    );
  });
});
