import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideHttpClient()],
    }).compileComponents();
  });

  it('opens Discover with links to the current product sections', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();

    const page = fixture.nativeElement as HTMLElement;
    const navigation = page.querySelector('nav');
    expect(page.querySelector('h1')?.textContent).toContain('Find your next favorite film.');
    expect(navigation?.querySelector('a[aria-current="page"]')?.textContent).toBe('Discover');
    expect(
      Array.from(navigation?.querySelectorAll('a') ?? []).map((link) => link.textContent?.trim()),
    ).toEqual(['Discover', 'Browse', 'Recommendations', 'Watchlist']);
  });

  it('redirects signed-out visitors from Account to Sign in', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/account');
    await fixture.whenStable();

    const page = fixture.nativeElement as HTMLElement;
    expect(router.url).toBe('/login?returnUrl=%2Faccount');
    expect(page.querySelector('h1')?.textContent?.trim()).toBe('Sign in');
  });

  it('sends signed-out visitors from Browse to sign in and preserves the destination', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/browse');
    await fixture.whenStable();

    expect(router.url).toBe('/login?returnUrl=%2Fbrowse');
    expect((fixture.nativeElement as HTMLElement).querySelector('h1')?.textContent?.trim()).toBe(
      'Sign in',
    );
  });

  it('sends signed-out visitors from Recommendations to sign in and preserves the destination', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/recommendations');
    await fixture.whenStable();

    expect(router.url).toBe('/login?returnUrl=%2Frecommendations');
    expect((fixture.nativeElement as HTMLElement).querySelector('h1')?.textContent?.trim()).toBe(
      'Sign in',
    );
  });
});
