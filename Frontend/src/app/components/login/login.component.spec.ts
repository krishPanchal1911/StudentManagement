import { TestBed } from '@angular/core/testing';
import { importProvidersFrom } from '@angular/core';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { Router } from '@angular/router';
import { throwError } from 'rxjs';
import { LoginComponent } from './login.component';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';

describe('LoginComponent', () => {
  const authService = jasmine.createSpyObj<AuthService>('AuthService', ['login']);
  const notificationService = jasmine.createSpyObj<NotificationService>('NotificationService', ['success']);
  const router = jasmine.createSpyObj<Router>('Router', ['navigate']);

  beforeEach(async () => {
    authService.login.calls.reset();
    notificationService.success.calls.reset();
    router.navigate.calls.reset();

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        importProvidersFrom(NoopAnimationsModule),
        { provide: AuthService, useValue: authService },
        { provide: NotificationService, useValue: notificationService },
        { provide: Router, useValue: router }
      ]
    }).compileComponents();
  });

  it('toggles password visibility', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    const component = fixture.componentInstance;

    expect(component.hidePassword).toBeTrue();
    component.togglePasswordVisibility();
    expect(component.hidePassword).toBeFalse();
  });

  it('shows the api error when login fails', () => {
    authService.login.and.returnValue(throwError(() => ({
      error: { message: 'Invalid credentials.' }
    })));

    const fixture = TestBed.createComponent(LoginComponent);
    const component = fixture.componentInstance;

    component.login();
    fixture.detectChanges();

    expect(component.errorMessage).toBe('Invalid credentials.');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Invalid credentials.');
  });
});
