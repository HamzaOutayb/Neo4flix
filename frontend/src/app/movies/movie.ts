export interface Movie {
  readonly id: number;
  readonly title: string;
  readonly year: string | null;
  readonly rated?: string | null;
  readonly released: string | null;
  readonly runtime: string | null;
  readonly genre: readonly string[];
  readonly director?: string | null;
  readonly writer?: string | null;
  readonly actors: string | null;
  readonly plot: string | null;
  readonly language?: string | null;
  readonly country?: string | null;
  readonly awards?: string | null;
  readonly poster: string | null;
  readonly metascore?: string | null;
  readonly imdbRating: string | null;
  readonly imdbVotes?: string | null;
  readonly imdbId?: string | null;
  readonly type?: string | null;
}

export interface MovieWriteRequest {
  readonly title: string;
  readonly year: string;
  readonly rated: string;
  readonly released: string;
  readonly runtime: string;
  readonly genre: string;
  readonly director: string;
  readonly writer: string;
  readonly actors: string;
  readonly plot: string;
  readonly language: string;
  readonly country: string;
  readonly awards: string;
  readonly poster: string;
  readonly metascore: string;
  readonly imdbRating: string;
  readonly imdbVotes: string;
  readonly imdbId: string;
}
