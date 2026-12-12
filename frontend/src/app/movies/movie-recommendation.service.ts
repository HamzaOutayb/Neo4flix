import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import type { Movie } from './movie';

@Injectable({ providedIn: 'root' })
export class MovieRecommendationService {
  private readonly http = inject(HttpClient);

  list(): Observable<readonly Movie[]> {
    return this.http.get<readonly Movie[]>(`${environment.apiBaseUrl}/recommendations`, {
      timeout: 15_000,
    });
  }
}
