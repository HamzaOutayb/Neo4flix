import { inject } from '@angular/core';
import { type HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

export const authTokenInterceptor: HttpInterceptorFn = (request, next) => {
  const token = inject(AuthService).accessToken();
  if (
    !token ||
    !request.url.startsWith(environment.apiBaseUrl) ||
    request.headers.has('Authorization')
  ) {
    return next(request);
  }

  return next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
