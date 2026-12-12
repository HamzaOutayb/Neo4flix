import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import type { Movie, MovieWriteRequest } from './movie';

@Injectable({ providedIn: 'root' })
export class MovieCatalogService {
  private readonly http = inject(HttpClient);

  list(): Observable<readonly Movie[]> {
    return this.http.get<readonly Movie[]>(`${environment.apiBaseUrl}/movies`, {
      timeout: 15_000,
    });
  }

  create(request: MovieWriteRequest): Observable<Movie> {
    return this.http.post<Movie>(`${environment.apiBaseUrl}/movies`, request);
  }

  update(id: number, request: MovieWriteRequest): Observable<Movie> {
    return this.http.put<Movie>(`${environment.apiBaseUrl}/movies/${id}`, request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${environment.apiBaseUrl}/movies/${id}`);
  }
}
