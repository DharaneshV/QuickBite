import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../features/auth/auth.service';
import { ProfileService } from '../../features/auth/profile.service';
import {
  authGuard,
  homeRedirectGuard,
  profileCompleteGuard,
  roleGuard,
} from './auth.guard';
import { authInterceptor } from '../interceptors/auth.interceptor';

describe('authGuard, roleGuard, and authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authService: AuthService;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('redirects unauthenticated users to /login with returnUrl', () => {
    const result = TestBed.runInInjectionContext(() =>
      authGuard({ data: {} } as never, { url: '/checkout' } as never)
    );

    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/login?returnUrl=%2Fcheckout');
  });

  it('enforces roleGuard for Admin routes', () => {
    localStorage.setItem('quickbite_auth_token', 'token-abc');
    localStorage.setItem(
      'quickbite_auth_user',
      JSON.stringify({ userId: 1, name: 'Cust', email: 'c@test.com', role: 'Customer' })
    );
    localStorage.setItem(
      'quickbite_auth_expires_at',
      new Date(Date.now() + 60_000).toISOString()
    );

    // Re-create AuthService so signal loads from localStorage
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    router = TestBed.inject(Router);

    const guard = roleGuard('Admin');
    const result = TestBed.runInInjectionContext(() =>
      guard({ data: {} } as never, { url: '/admin' } as never)
    );

    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/');
  });

  it('attaches Bearer token to API requests and logs out on 401', () => {
    const logoutSpy = vi.spyOn(authService, 'logout').mockImplementation(() => undefined);
    vi.spyOn(authService, 'getToken').mockReturnValue('bearer-xyz');

    http.get(`${environment.apiUrl}/orders/my`).subscribe({
      error: () => undefined,
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/orders/my`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer bearer-xyz');

    req.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    expect(logoutSpy).toHaveBeenCalled();
  });

  it('skips Authorization header on external URLs and skips logout on /auth/login 401', () => {
    const logoutSpy = vi.spyOn(authService, 'logout').mockImplementation(() => undefined);
    vi.spyOn(authService, 'getToken').mockReturnValue('bearer-xyz');

    http.get('https://external.example.com/data').subscribe();
    const extReq = httpMock.expectOne('https://external.example.com/data');
    expect(extReq.request.headers.has('Authorization')).toBe(false);
    extReq.flush({});

    http.post(`${environment.apiUrl}/auth/login`, {}).subscribe({ error: () => undefined });
    const loginReq = httpMock.expectOne(`${environment.apiUrl}/auth/login`);
    loginReq.flush({ message: 'Invalid' }, { status: 401, statusText: 'Unauthorized' });
    expect(logoutSpy).not.toHaveBeenCalled();
  });

  it('allows roleGuard when user has matching role', () => {
    vi.spyOn(authService, 'isAuthenticated').mockReturnValue(true);
    vi.spyOn(authService, 'hasRole').mockReturnValue(true);

    const guard = roleGuard('Admin');
    const result = TestBed.runInInjectionContext(() =>
      guard({ data: {} } as never, { url: '/admin' } as never)
    );
    expect(result).toBe(true);
  });

  it('redirects incomplete customers to /profile via profileCompleteGuard and allows complete ones', () => {
    const profileService = TestBed.inject(ProfileService);

    const unauthResult = TestBed.runInInjectionContext(() =>
      profileCompleteGuard({ data: {} } as never, { url: '/products' } as never)
    );
    expect(router.serializeUrl(unauthResult as UrlTree)).toBe('/login?returnUrl=%2Fproducts');

    vi.spyOn(authService, 'isAuthenticated').mockReturnValue(true);
    vi.spyOn(authService, 'currentUser').mockReturnValue({
      userId: 12,
      name: 'Cust',
      email: 'c@test.com',
      role: 'Customer',
    });
    vi.spyOn(authService, 'isAdmin').mockReturnValue(false);

    const incompleteResult = TestBed.runInInjectionContext(() =>
      profileCompleteGuard({ data: {} } as never, { url: '/products' } as never)
    );
    expect(router.serializeUrl(incompleteResult as UrlTree)).toBe('/profile?returnUrl=%2Fproducts');

    profileService.saveProfile(12, {
      fullName: 'Cust',
      phoneNumber: '555-0100',
      addressLine: '1 Main St',
      city: 'Austin',
      postalCode: '78701',
    });

    const completeResult = TestBed.runInInjectionContext(() =>
      profileCompleteGuard({ data: {} } as never, { url: '/products' } as never)
    );
    expect(completeResult).toBe(true);
  });

  it('routes homeRedirectGuard based on auth, role, and profile completeness', () => {
    const profileService = TestBed.inject(ProfileService);

    const signedOut = TestBed.runInInjectionContext(() =>
      homeRedirectGuard({ data: {} } as never, { url: '/' } as never)
    );
    expect(router.serializeUrl(signedOut as UrlTree)).toBe('/login');

    const isAuthSpy = vi.spyOn(authService, 'isAuthenticated').mockReturnValue(true);
    const isAdminSpy = vi.spyOn(authService, 'isAdmin').mockReturnValue(true);

    const adminRoute = TestBed.runInInjectionContext(() =>
      homeRedirectGuard({ data: {} } as never, { url: '/' } as never)
    );
    expect(router.serializeUrl(adminRoute as UrlTree)).toBe('/admin');

    isAuthSpy.mockReturnValue(true);
    isAdminSpy.mockReturnValue(false);
    vi.spyOn(authService, 'currentUser').mockReturnValue({
      userId: 22,
      name: 'Cust',
      email: 'c@test.com',
      role: 'Customer',
    });

    const incompleteCustomer = TestBed.runInInjectionContext(() =>
      homeRedirectGuard({ data: {} } as never, { url: '/' } as never)
    );
    expect(router.serializeUrl(incompleteCustomer as UrlTree)).toBe('/profile');

    profileService.saveProfile(22, {
      fullName: 'Cust',
      phoneNumber: '555-0100',
      addressLine: '1 Main St',
      city: 'Austin',
      postalCode: '78701',
    });

    const completeCustomer = TestBed.runInInjectionContext(() =>
      homeRedirectGuard({ data: {} } as never, { url: '/' } as never)
    );
    expect(router.serializeUrl(completeCustomer as UrlTree)).toBe('/products');
  });
});
