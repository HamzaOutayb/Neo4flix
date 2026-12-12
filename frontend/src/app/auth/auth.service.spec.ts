import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { AuthService } from './auth.service';

const storageKey = 'neo4flix.session';

function testToken(exp: number, role = 'USER'): string {
  return `header.${btoa(JSON.stringify({ exp, role }))}.signature`;
}

describe('AuthService', () => {
  beforeEach(() => {
    sessionStorage.removeItem(storageKey);
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    sessionStorage.removeItem(storageKey);
    vi.useRealTimers();
  });

  it('creates an account without signing in', async () => {
    vi.useFakeTimers();
    const service = TestBed.inject(AuthService);
    const form = { email: 'Films@example.com', username: 'FilmFan', password: 'Example!' };
    const result = firstValueFrom(service.register(form));
    const request = TestBed.inject(HttpTestingController).expectOne('/api/v1/auth/register');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(form);
    request.flush(
      { message: 'Account created. Please sign in to continue.' },
      { status: 201, statusText: 'Created' },
    );
    await result;

    expect(service.email()).toBeNull();
    expect(service.isSignedIn()).toBe(false);
    expect(sessionStorage.getItem(storageKey)).not.toContain(form.password);
    expect(sessionStorage.getItem(storageKey)).toBeNull();
  });

  it('does not restore a token that expired before the page loaded', () => {
    const expired = Math.floor(Date.now() / 1000) - 1;
    sessionStorage.setItem(
      storageKey,
      JSON.stringify({ email: 'films@example.com', token: testToken(expired) }),
    );

    const service = TestBed.inject(AuthService);
    expect(service.email()).toBeNull();
    expect(service.sessionExpired()).toBe(true);
    expect(sessionStorage.getItem(storageKey)).toBeNull();
  });

  it('exposes the admin claim for admin-only controls', () => {
    const expires = Math.floor(Date.now() / 1000) + 3600;
    sessionStorage.setItem(
      storageKey,
      JSON.stringify({
        email: 'admin@example.com',
        token: testToken(expires, 'ADMIN'),
      }),
    );

    const service = TestBed.inject(AuthService);
    expect(service.isAdmin()).toBe(true);
  });

  it('maps a duplicate username to its registration field', async () => {
    const service = TestBed.inject(AuthService);
    const result = firstValueFrom(
      service.register({
        email: 'films@example.com',
        username: 'FilmFan',
        password: 'Example!',
      }),
    );
    TestBed.inject(HttpTestingController)
      .expectOne('/api/v1/auth/register')
      .flush({ detail: 'Username already exists' }, { status: 409, statusText: 'Conflict' });

    await expect(result).rejects.toMatchObject({ field: 'username' });
    expect(service.email()).toBeNull();
  });

  it('creates and expires a session only after the email verification code is accepted', async () => {
    vi.useFakeTimers();
    const service = TestBed.inject(AuthService);
    const http = TestBed.inject(HttpTestingController);
    const challengeResult = firstValueFrom(
      service.login({ email: 'Films@example.com', password: 'Example!' }),
    );
    const challengeRequest = http.expectOne('/api/v1/auth/login');
    expect(challengeRequest.request.body).toEqual({
      email: 'Films@example.com',
      password: 'Example!',
    });
    challengeRequest.flush({ challengeId: 'opaque-challenge' });
    await challengeResult;

    expect(service.isSignedIn()).toBe(false);
    expect(service.email()).toBeNull();

    const expires = Math.floor(Date.now() / 1000) + 60;
    const verificationResult = firstValueFrom(
      service.verifyLogin({ challengeId: 'opaque-challenge', code: '123456' }, 'Films@example.com'),
    );
    const verificationRequest = http.expectOne('/api/v1/auth/login/verify');
    expect(verificationRequest.request.body).toEqual({
      challengeId: 'opaque-challenge',
      code: '123456',
    });
    verificationRequest.flush({ token: testToken(expires) });
    await verificationResult;

    expect(service.isSignedIn()).toBe(true);
    expect(service.email()).toBe('films@example.com');

    vi.advanceTimersByTime(60_000);
    expect(service.isSignedIn()).toBe(false);
    expect(service.sessionExpired()).toBe(true);
    expect(sessionStorage.getItem(storageKey)).toBeNull();
  });

  it('rejects a successful HTTP response without a usable token', async () => {
    const service = TestBed.inject(AuthService);
    const result = firstValueFrom(
      service.login({ email: 'films@example.com', password: 'Example!' }),
    );
    TestBed.inject(HttpTestingController).expectOne('/api/v1/auth/login').flush(null);

    await expect(result).rejects.toThrow('invalid verification request');
    expect(service.email()).toBeNull();
  });
});
