export interface Movie {
  readonly id: number;
  readonly title: string;
  readonly year: string | null;
  readonly released: string | null;
  readonly runtime: string | null;
  readonly genre: readonly string[];
  readonly actors: string | null;
  readonly plot: string | null;
  readonly poster: string | null;
  readonly imdbRating: string | null;
}
