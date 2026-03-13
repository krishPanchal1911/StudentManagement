import { CommonModule, DOCUMENT } from '@angular/common';
import { Component, Inject } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from './services/auth.service';
import { NotificationService } from './services/notification.service';

interface NavigationItem {
  label: string;
  path: string;
  icon: string;
  exact?: boolean;
}

type ThemeMode = 'light' | 'dark';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatDividerModule
  ],
  templateUrl: './app.component.html'
})
export class AppComponent {
  private readonly themeStorageKey = 'sms_theme';
  readonly navigationItems: NavigationItem[] = [
    { label: 'Students', path: '/students', icon: 'groups', exact: true },
    { label: 'Add Student', path: '/add-student', icon: 'person_add' }
  ];

  isMobileNav = false;
  isLoginRoute = false;
  isMobileDrawerOpen = false;
  currentTheme: ThemeMode = 'light';

  constructor(
    @Inject(DOCUMENT) private document: Document,
    public authService: AuthService,
    private notificationService: NotificationService,
    private router: Router,
    private breakpointObserver: BreakpointObserver
  ) {
    this.applyTheme(this.getPreferredTheme());
    this.syncRouteState(this.router.url);
    this.breakpointObserver.observe('(max-width: 959.98px)').subscribe((result) => {
      this.isMobileNav = result.matches;
      if (!result.matches) {
        this.isMobileDrawerOpen = false;
      }
    });

    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.syncRouteState(event.urlAfterRedirects);
        this.closeMobileNav();
      });
  }

  get showAuthenticatedShell(): boolean {
    return this.authService.isAuthenticated() && !this.isLoginRoute;
  }

  get username(): string {
    return this.authService.getUsername();
  }

  get themeLabel(): string {
    return this.currentTheme === 'dark' ? 'Light mode' : 'Dark mode';
  }

  get themeIcon(): string {
    return this.currentTheme === 'dark' ? 'light_mode' : 'dark_mode';
  }

  toggleMobileNav(): void {
    if (!this.isMobileNav) {
      return;
    }

    this.isMobileDrawerOpen = !this.isMobileDrawerOpen;
  }

  closeMobileNav(): void {
    if (this.isMobileNav) {
      this.isMobileDrawerOpen = false;
    }
  }

  toggleTheme(): void {
    this.applyTheme(this.currentTheme === 'light' ? 'dark' : 'light');
  }

  logout(): void {
    this.closeMobileNav();
    this.authService.logout();
    this.notificationService.info('Logged out successfully.');
    this.router.navigate(['/login']);
  }

  private syncRouteState(url: string): void {
    this.isLoginRoute = url.startsWith('/login');
  }

  private getPreferredTheme(): ThemeMode {
    const savedTheme = localStorage.getItem(this.themeStorageKey);

    if (savedTheme === 'light' || savedTheme === 'dark') {
      return savedTheme;
    }

    return 'light';
  }

  private applyTheme(theme: ThemeMode): void {
    this.currentTheme = theme;
    this.document.body.dataset['theme'] = theme;
    localStorage.setItem(this.themeStorageKey, theme);
  }
}
