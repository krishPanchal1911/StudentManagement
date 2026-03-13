import { Component } from '@angular/core';
import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { TestBed } from '@angular/core/testing';
import { importProvidersFrom } from '@angular/core';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { provideRouter, Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { AppComponent } from './app.component';
import { AuthService } from './services/auth.service';
import { NotificationService } from './services/notification.service';

@Component({ standalone: true, template: '<p>Login works</p>' })
class DummyLoginComponent {}

@Component({ standalone: true, template: '<p>Students works</p>' })
class DummyStudentsComponent {}

class BreakpointObserverStub {
  private readonly subject = new BehaviorSubject<BreakpointState>({
    matches: false,
    breakpoints: {}
  });

  observe(): BehaviorSubject<BreakpointState> {
    return this.subject;
  }

  setMatches(matches: boolean): void {
    this.subject.next({
      matches,
      breakpoints: {
        '(max-width: 959.98px)': matches
      }
    });
  }
}

class AuthServiceStub {
  authenticated = false;
  username = 'Test Admin';
  readonly logout = jasmine.createSpy('logout');

  isAuthenticated(): boolean {
    return this.authenticated;
  }

  getUsername(): string {
    return this.username;
  }
}

class NotificationServiceStub {
  readonly info = jasmine.createSpy('info');
}

describe('AppComponent', () => {
  let router: Router;
  let authService: AuthServiceStub;
  let breakpointObserver: BreakpointObserverStub;

  beforeEach(async () => {
    localStorage.clear();
    delete document.body.dataset['theme'];
    authService = new AuthServiceStub();
    breakpointObserver = new BreakpointObserverStub();

    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([
          { path: 'login', component: DummyLoginComponent },
          { path: 'students', component: DummyStudentsComponent }
        ]),
        importProvidersFrom(NoopAnimationsModule),
        { provide: AuthService, useValue: authService },
        { provide: BreakpointObserver, useValue: breakpointObserver },
        { provide: NotificationService, useClass: NotificationServiceStub }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
  });

  it('renders the login hero when the user is on the login route', async () => {
    authService.authenticated = false;
    const fixture = TestBed.createComponent(AppComponent);

    await router.navigateByUrl('/login');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.auth-layout')).not.toBeNull();
    expect(element.textContent).toContain('Student records with a calmer, cleaner workflow.');
    expect(element.querySelector('.app-toolbar')).toBeNull();
  });

  it('renders the authenticated desktop shell and session details', async () => {
    authService.authenticated = true;
    breakpointObserver.setMatches(false);
    const fixture = TestBed.createComponent(AppComponent);

    await router.navigateByUrl('/students');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.app-toolbar')).not.toBeNull();
    expect(element.textContent).toContain('Academic Control Center');
    expect(element.textContent).toContain('Test Admin');
  });

  it('shows the mobile menu trigger at small breakpoints', async () => {
    authService.authenticated = true;
    breakpointObserver.setMatches(true);
    const fixture = TestBed.createComponent(AppComponent);

    await router.navigateByUrl('/students');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button[aria-label="Open navigation menu"]');
    expect(button).not.toBeNull();
  });

  it('toggles the persisted theme mode', async () => {
    authService.authenticated = true;
    const fixture = TestBed.createComponent(AppComponent);

    await router.navigateByUrl('/students');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(document.body.dataset['theme']).toBe('light');

    fixture.componentInstance.toggleTheme();

    expect(document.body.dataset['theme']).toBe('dark');
    expect(localStorage.getItem('sms_theme')).toBe('dark');
  });
});
