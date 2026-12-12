import { HttpErrorResponse } from '@angular/common/http';

export interface LoginRequest {
  readonly email: string;
  readonly password: string;
}

export interface LoginChallengeResponse {
  readonly challengeId: string;
}

export interface LoginVerificationRequest {
  readonly challengeId: string;
  readonly code: string;
}

export interface RegisterRequest extends LoginRequest {
  readonly username: string;
}

export interface TokenResponse {
  readonly token: string;
}

export type AuthField = 'email' | 'username' | 'password' | 'code';

export class AuthFailure extends Error {
  constructor(
    message: string,
    readonly field?: AuthField,
  ) {
    super(message);
  }
}

export function authFailure(error: unknown): AuthFailure {
  if (!(error instanceof HttpErrorResponse)) {
    return new AuthFailure('Something went wrong. Please try again.');
  }

  const problem: unknown = error.error;
  const detail =
    problem &&
    typeof problem === 'object' &&
    'detail' in problem &&
    typeof problem.detail === 'string'
      ? problem.detail
      : undefined;

  switch (error.status) {
    case 0:
      return new AuthFailure(
        'The server couldn’t be reached. Check your connection and try again.',
      );
    case 400:
      return new AuthFailure(detail || 'Check your details and try again.');
    case 401:
      if (detail === 'Invalid or expired verification code') {
        return new AuthFailure(
          'That verification code is invalid or expired. Try signing in again.',
        );
      }
      return new AuthFailure('That email and password don’t match. Check them and try again.');
    case 409:
      if (detail === 'Email already exists') {
        return new AuthFailure(
          'An account already uses this email. Sign in or use another email.',
          'email',
        );
      }
      if (detail === 'Username already exists') {
        return new AuthFailure('This username is taken. Choose another one.', 'username');
      }
      return new AuthFailure('An account already uses these details. Try signing in.');
    default:
      return new AuthFailure('The account service is unavailable right now. Please try again.');
  }
}
