import { DOCUMENT } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  AuthFailure,
  authFailure,
  type LoginChallengeResponse,
  type LoginRequest,
  type LoginVerificationRequest,
  type RegisterRequest,
  type TokenResponse,
} from './auth-api';

const storageKey = 'neo4flix.session';

interface Credentials {
  readonly token: string;
  readonly email: string;
}

interface Session extends Credentials {
  readonly expiresAt: number;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly current = signal<Session | null>(null);
  private readonly expired = signal(false);
  private expirationTimer: ReturnType<typeof setTimeout> | undefined;

  readonly email = computed(() => this.current()?.email ?? null);
  readonly isAdmin = computed(() => tokenRole(this.current()?.token) === 'ADMIN');
  readonly sessionExpired = this.expired.asReadonly();

  constructor() {
    this.restoreSession();
    inject(DestroyRef).onDestroy(() => clearTimeout(this.expirationTimer));
  }

  login(request: LoginRequest): Observable<LoginChallengeResponse> {
    return this.http
      .post<LoginChallengeResponse>(
        `${environment.apiBaseUrl}/auth/login`,
        { ...request, email: request.email.trim() },
        { timeout: 12_000 },
      )
      .pipe(
        catchError((error: unknown) => throwError(() => authFailure(error))),
        map((response) => {
          if (!response || typeof response.challengeId !== 'string' || !response.challengeId) {
            throw new AuthFailure(
              'The server returned an invalid verification request. Please try again.',
            );
          }
          return response;
        }),
      );
  }

  verifyLogin(request: LoginVerificationRequest, email: string): Observable<void> {
    return this.http
      .post<TokenResponse>(`${environment.apiBaseUrl}/auth/login/verify`, request, {
        timeout: 12_000,
      })
      .pipe(
        catchError((error: unknown) => throwError(() => authFailure(error))),
        map((response) => this.activateToken(response, email)),
      );
  }

  private authenticateRegistration(request: RegisterRequest): Observable<void> {
    return this.http
      .post<void>(
        `${environment.apiBaseUrl}/auth/register`,
        { ...request, email: request.email.trim() },
        { timeout: 12_000 },
      )
      .pipe(
        catchError((error: unknown) => throwError(() => authFailure(error))),
        map(() => undefined),
      );
  }

  register(request: RegisterRequest): Observable<void> {
    return this.authenticateRegistration(request);
  }

  isSignedIn(): boolean {
    const session = this.current();
    if (session && session.expiresAt <= Date.now()) {
      this.endSession(true);
      return false;
    }
    return session !== null;
  }

  accessToken(): string | null {
    return this.isSignedIn() ? (this.current()?.token ?? null) : null;
  }

  signOut(): void {
    this.endSession(false);
  }

  private activateToken(response: TokenResponse, email: string): void {
    const token = response?.token;
    const expiresAt = tokenExpiresAt(token);
    if (expiresAt === null || expiresAt <= Date.now()) {
      throw new AuthFailure('The server returned an invalid session. Please try signing in again.');
    }
    const credentials = { token, email: email.trim().toLowerCase() };
    this.activate({ ...credentials, expiresAt });
    this.persist(credentials);
  }

  private activate(session: Session): void {
    clearTimeout(this.expirationTimer);
    this.expired.set(false);
    this.current.set(session);
    this.expirationTimer = setTimeout(() => this.endSession(true), session.expiresAt - Date.now());
  }

  private endSession(expired: boolean): void {
    clearTimeout(this.expirationTimer);
    this.expired.set(expired);
    this.current.set(null);
    this.persist(null);
  }

  private restoreSession(): void {
    try {
      const raw = this.window?.sessionStorage.getItem(storageKey);
      if (!raw) return;

      const saved: unknown = JSON.parse(raw);
      if (
        !saved ||
        typeof saved !== 'object' ||
        !('token' in saved) ||
        !('email' in saved) ||
        typeof saved.token !== 'string' ||
        typeof saved.email !== 'string' ||
        !saved.email
      ) {
        this.persist(null);
        return;
      }

      const expiresAt = tokenExpiresAt(saved.token);
      if (expiresAt === null || expiresAt <= Date.now()) {
        this.endSession(expiresAt !== null);
        return;
      }

      this.activate({ token: saved.token, email: saved.email, expiresAt });
    } catch {
      this.persist(null);
    }
  }

  private persist(credentials: Credentials | null): void {
    try {
      const storage = this.window?.sessionStorage;
      if (credentials) {
        storage?.setItem(storageKey, JSON.stringify(credentials));
      } else {
        storage?.removeItem(storageKey);
      }
    } catch {
      // Session storage can be disabled. The current tab can still sign in.
    }
  }
}

function tokenExpiresAt(token: unknown): number | null {
  if (typeof token !== 'string') return null;

  const parts = token.split('.');
  if (parts.length !== 3 || parts.some((part) => !part)) return null;

  try {
    const claims: unknown = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (
      claims &&
      typeof claims === 'object' &&
      'exp' in claims &&
      typeof claims.exp === 'number' &&
      Number.isFinite(claims.exp * 1000)
    ) {
      return claims.exp * 1000;
    }
  } catch {
    return null;
  }
  return null;
}

function tokenRole(token: string | undefined): string | null {
  const payload = token?.split('.')[1];
  if (!payload) return null;

  try {
    const claims: unknown = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    if (claims && typeof claims === 'object' && 'role' in claims && typeof claims.role === 'string') {
      return claims.role;
    }
  } catch {
    return null;
  }
  return null;
}
