import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { UserService } from '../../services/user.service';
import { AdminService } from '../../services/admin.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterModule, CommonModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
role: string = 'user';

  user = {
    email: '',
    password: ''
  };
  windows: any;

  constructor(
    private adminService: AdminService,
    private userService: UserService,
    private router: Router,private auth: AuthService
  ) {}

  setRole(selected: string) {
    this.role = selected;
  }

  login() {

    if (this.role === 'admin') {

      this.adminService.login(this.user).subscribe({
        next: (res: any) => {
          this.auth.saveUser(res);
          alert('Admin Login Successful ✅');
          this.router.navigate(['/dashboard']);
        },
        error: (error: HttpErrorResponse) => {
          this.showLoginError(error);
        }
      });

    } else {

      this.userService.login(this.user).subscribe({
        next: (res: any) => {
          this.auth.saveUser(res);
          alert('User Login Successful ✅');
          this.router.navigate(['/']);
        },
        error: (error: HttpErrorResponse) => {
          this.showLoginError(error);
        }
      });

    }
  }

  private showLoginError(error: HttpErrorResponse): void {
    if (error.status === 0) {
      alert('Cannot reach the server. Please make sure the backend is running.');
      return;
    }

    if (error.status === 401) {
      alert(`Invalid credentials for the selected ${this.role} account. Check your email, password, and account type.`);
      return;
    }

    if (error.status === 403) {
      alert('This account is not permitted to sign in with the selected account type.');
      return;
    }

    if (error.status >= 500) {
      alert('The login service is unavailable. Please try again later.');
      return;
    }

    alert('Login could not be completed. Please try again.');
  }
}
