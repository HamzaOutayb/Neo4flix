import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface MovieRatingSummary {
  readonly averageRating: number;
  readonly ratingCount: number;
  readonly userRating: number | null;
}

@Injectable({ providedIn: 'root' })
export class MovieRatingService {
  private readonly http = inject(HttpClient);

  summary(movieId: number): Observable<MovieRatingSummary> {
    return this.http.get<MovieRatingSummary>(
      `${environment.apiBaseUrl}/ratings/movies/${movieId}`,
    );
  }

  rate(movieId: number, score: number): Observable<MovieRatingSummary> {
    return this.http.post<MovieRatingSummary>(
      `${environment.apiBaseUrl}/ratings/movies/${movieId}`,
      { score },
    );
  }
}
