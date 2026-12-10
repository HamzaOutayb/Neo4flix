import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import type { Movie } from './movie';

@Injectable({ providedIn: 'root' })
export class MovieCatalogService {
  private readonly http = inject(HttpClient);

  list(): Observable<readonly Movie[]> {
    return this.http.get<readonly Movie[]>(`${environment.apiBaseUrl}/movies`, {
      timeout: 15_000,
    });
  }
}
