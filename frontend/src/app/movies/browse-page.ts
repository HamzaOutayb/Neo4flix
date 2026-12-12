import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  signal,
  ViewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, finalize, map, merge, of, startWith, Subject, switchMap } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { Icon } from '../shared/icon';
import { MovieRatingService, type MovieRatingSummary } from './movie-rating.service';
import { MovieCatalogService } from './movie-catalog.service';
import { MovieRecommendationService } from './movie-recommendation.service';
import type { Movie, MovieWriteRequest } from './movie';

type MovieDialogMode = 'details' | 'create' | 'edit' | null;

interface MovieField {
  readonly name: keyof MovieWriteRequest;
  readonly label: string;
  readonly required?: boolean;
  readonly multiline?: boolean;
}

type BrowseState =
  | { readonly kind: 'loading' }
  | { readonly kind: 'ready'; readonly movies: readonly Movie[] }
  | { readonly kind: 'error'; readonly message: string; readonly needsSignIn: boolean };

const PAGE_SIZE = 24;

function errorMessage(error: unknown, recommendations: boolean): { message: string; needsSignIn: boolean } {
  if (error instanceof HttpErrorResponse && error.status === 401) {
    return {
      message: recommendations
        ? 'Your session expired. Sign in again to view your recommendations.'
        : 'Your session expired. Sign in again to browse the movie catalog.',
      needsSignIn: true,
    };
  }
  if (error instanceof HttpErrorResponse && error.status === 0) {
    return {
      message: 'The movie service could not be reached. Check your connection and try again.',
      needsSignIn: false,
    };
  }
  return {
    message: 'The movie catalog could not be loaded. Please try again.',
    needsSignIn: false,
  };
}

@Component({
  selector: 'app-browse-page',
  imports: [ReactiveFormsModule, RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './browse-page.html',
  styleUrl: './browse-page.css',
})
export class BrowsePage {
  private readonly catalog = inject(MovieCatalogService);
  private readonly recommendationService = inject(MovieRecommendationService);
  private readonly recommendations = inject(ActivatedRoute).snapshot.data['recommendations'] === true;
  private readonly ratingService = inject(MovieRatingService);
  private readonly auth = inject(AuthService);
  private readonly formBuilder = inject(FormBuilder).nonNullable;
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly reload = new Subject<void>();
  private returnFocus: HTMLElement | null = null;

  @ViewChild('movieDialog') private movieDialog?: ElementRef<HTMLDialogElement>;

  protected readonly query = signal('');
  protected readonly selectedGenre = signal('');
  protected readonly visibleLimit = signal(PAGE_SIZE);
  protected readonly skeletonCards = Array.from({ length: 8 });
  protected readonly isAdmin = this.auth.isAdmin;
  protected readonly isRecommendations = this.recommendations;
  protected readonly dialogMode = signal<MovieDialogMode>(null);
  protected readonly selectedMovie = signal<Movie | null>(null);
  protected readonly ratingSummary = signal<MovieRatingSummary | null>(null);
  protected readonly ratingDraft = signal<number | null>(null);
  protected readonly ratingLoading = signal(false);
  protected readonly ratingSubmitting = signal(false);
  protected readonly ratingError = signal<string | null>(null);
  protected readonly ratingMessage = signal<string | null>(null);
  protected readonly movieSaving = signal(false);
  protected readonly movieActionError = signal<string | null>(null);
  protected readonly movieFormSubmitted = signal(false);
  protected readonly movieFields: readonly MovieField[] = [
    { name: 'title', label: 'Title', required: true },
    { name: 'year', label: 'Year' },
    { name: 'rated', label: 'Rated' },
    { name: 'released', label: 'Release date' },
    { name: 'runtime', label: 'Runtime' },
    { name: 'genre', label: 'Genres (comma-separated)', required: true },
    { name: 'director', label: 'Director' },
    { name: 'writer', label: 'Writer' },
    { name: 'actors', label: 'Actors' },
    { name: 'plot', label: 'Plot', multiline: true },
    { name: 'language', label: 'Language' },
    { name: 'country', label: 'Country' },
    { name: 'awards', label: 'Awards' },
    { name: 'poster', label: 'Poster URL' },
    { name: 'metascore', label: 'Metascore' },
    { name: 'imdbRating', label: 'IMDb rating' },
    { name: 'imdbVotes', label: 'IMDb votes' },
    { name: 'imdbId', label: 'IMDb ID' },
  ] as const;
  protected readonly movieForm = this.formBuilder.group({
    title: ['', Validators.required],
    year: [''],
    rated: [''],
    released: [''],
    runtime: [''],
    genre: ['', Validators.required],
    director: [''],
    writer: [''],
    actors: [''],
    plot: [''],
    language: [''],
    country: [''],
    awards: [''],
    poster: [''],
    metascore: [''],
    imdbRating: [''],
    imdbVotes: [''],
    imdbId: [''],
  });
  protected readonly state = toSignal(
    merge(of(undefined), this.reload).pipe(
      switchMap(() => {
        const movies = this.recommendations
          ? this.recommendationService.list()
          : this.catalog.list();
        return movies.pipe(
          map((movies): BrowseState => ({ kind: 'ready', movies })),
          startWith({ kind: 'loading' } as BrowseState),
          catchError((error: unknown) => {
            const failure = errorMessage(error, this.recommendations);
            return of<BrowseState>({
              kind: 'error',
              message: failure.message,
              needsSignIn: failure.needsSignIn,
            });
          }),
        );
      }),
    ),
    { initialValue: { kind: 'loading' } as BrowseState },
  );
  private readonly movies = computed(() => {
    const state = this.state();
    return state.kind === 'ready' ? state.movies : [];
  });
  protected readonly genres = computed(() =>
    [...new Set(this.movies().flatMap((movie) => movie.genre ?? []))].sort((a, b) =>
      a.localeCompare(b),
    ),
  );
  protected readonly filteredMovies = computed(() => {
    const query = this.query().trim().toLocaleLowerCase();
    const genre = this.selectedGenre();
    return this.movies().filter((movie) => {
      const matchesGenre = !genre || movie.genre?.includes(genre);
      const searchableText = [
        movie.title,
        movie.year,
        movie.released,
        movie.genre?.join(' '),
        movie.actors,
        movie.plot,
      ]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase();
      return matchesGenre && (!query || searchableText.includes(query));
    });
  });
  protected readonly visibleMovies = computed(() =>
    this.filteredMovies().slice(0, this.visibleLimit()),
  );

  protected openMovie(movie: Movie, event: Event): void {
    this.rememberFocus(event);
    this.selectedMovie.set(movie);
    this.dialogMode.set('details');
    this.ratingSummary.set(null);
    this.ratingDraft.set(null);
    this.ratingError.set(null);
    this.ratingMessage.set(null);
    this.movieActionError.set(null);
    this.showDialog();

    this.ratingLoading.set(true);
    this.ratingService
      .summary(movie.id)
      .pipe(finalize(() => this.ratingLoading.set(false)))
      .subscribe({
        next: (summary) => {
          this.ratingSummary.set(summary);
          this.ratingDraft.set(summary.userRating);
        },
        error: () => this.ratingError.set('Could not load ratings. Please try again.'),
      });
  }

  protected createMovie(event: Event): void {
    if (!this.isAdmin()) return;
    this.rememberFocus(event);
    this.selectedMovie.set(null);
    this.movieFormSubmitted.set(false);
    this.movieActionError.set(null);
    this.movieForm.reset();
    this.dialogMode.set('create');
    this.showDialog();
  }

  protected editMovie(movie: Movie, event: Event): void {
    if (!this.isAdmin()) return;
    if (!this.movieDialog?.nativeElement.open) {
      this.rememberFocus(event);
      this.showDialog();
    }
    this.selectedMovie.set(movie);
    this.movieFormSubmitted.set(false);
    this.movieActionError.set(null);
    this.movieForm.reset({
      title: movie.title,
      year: movie.year ?? '',
      rated: movie.rated ?? '',
      released: movie.released ?? '',
      runtime: movie.runtime ?? '',
      genre: movie.genre.join(', '),
      director: movie.director ?? '',
      writer: movie.writer ?? '',
      actors: movie.actors ?? '',
      plot: movie.plot ?? '',
      language: movie.language ?? '',
      country: movie.country ?? '',
      awards: movie.awards ?? '',
      poster: movie.poster ?? '',
      metascore: movie.metascore ?? '',
      imdbRating: movie.imdbRating ?? '',
      imdbVotes: movie.imdbVotes ?? '',
      imdbId: movie.imdbId ?? '',
    });
    this.dialogMode.set('edit');
  }

  protected saveMovie(event: Event): void {
    event.preventDefault();
    if (!this.isAdmin()) return;
    this.movieFormSubmitted.set(true);
    this.movieForm.markAllAsTouched();
    if (this.movieForm.invalid || this.movieSaving()) return;

    const request = this.movieForm.getRawValue();
    const movie = this.selectedMovie();
    const saveRequest =
      this.dialogMode() === 'edit' && movie
        ? this.catalog.update(movie.id, request)
        : this.catalog.create(request);
    this.movieSaving.set(true);
    this.movieActionError.set(null);
    saveRequest.pipe(finalize(() => this.movieSaving.set(false))).subscribe({
      next: () => {
        this.closeDialog();
        this.reload.next();
      },
      error: () => this.movieActionError.set('Could not save this movie. Please try again.'),
    });
  }

  protected deleteMovie(movie: Movie): void {
    if (!this.isAdmin() || !this.window?.confirm(`Delete "${movie.title}" from the catalog?`)) {
      return;
    }

    this.movieActionError.set(null);
    this.catalog.delete(movie.id).subscribe({
      next: () => {
        if (this.selectedMovie()?.id === movie.id) this.closeDialog();
        this.reload.next();
      },
      error: () => this.movieActionError.set('Could not delete this movie. Please try again.'),
    });
  }

  protected selectRating(score: number): void {
    this.ratingDraft.set(score);
    this.ratingMessage.set(null);
  }

  protected saveRating(): void {
    const movie = this.selectedMovie();
    const score = this.ratingDraft();
    if (!movie || !score || this.ratingSubmitting()) return;

    this.ratingSubmitting.set(true);
    this.ratingError.set(null);
    this.ratingMessage.set(null);
    this.ratingService
      .rate(movie.id, score)
      .pipe(finalize(() => this.ratingSubmitting.set(false)))
      .subscribe({
        next: (summary) => {
          this.ratingSummary.set(summary);
          this.ratingDraft.set(summary.userRating ?? score);
          this.ratingMessage.set('Your rating has been saved.');
        },
        error: () => this.ratingError.set('Could not save your rating. Please try again.'),
      });
  }

  protected closeDialog(): void {
    const dialog = this.movieDialog?.nativeElement;
    if (dialog?.open && typeof dialog.close === 'function') {
      dialog.close();
      return;
    }
    dialog?.removeAttribute('open');
    this.onDialogClosed();
  }

  protected onDialogClosed(): void {
    this.dialogMode.set(null);
    this.selectedMovie.set(null);
    this.returnFocus?.focus();
    this.returnFocus = null;
  }

  protected closeOnBackdrop(event: MouseEvent): void {
    if (event.target === this.movieDialog?.nativeElement) {
      this.closeDialog();
    }
  }

  private rememberFocus(event: Event): void {
    const target = event.currentTarget;
    this.returnFocus = target instanceof HTMLElement ? target : null;
  }

  private showDialog(): void {
    const dialog = this.movieDialog?.nativeElement;
    if (dialog && typeof dialog.showModal === 'function') {
      const viewportWidth = this.window?.visualViewport?.width ?? this.window?.innerWidth ?? 0;
      const layoutWidth = dialog.ownerDocument.documentElement.getBoundingClientRect().width;
      const scrollbarOffset = layoutWidth
        ? Math.max(0, viewportWidth - layoutWidth) / 2
        : 0;
      dialog.style.setProperty('--movie-dialog-x-offset', `${scrollbarOffset}px`);
      dialog.showModal();
    } else {
      dialog?.setAttribute('open', '');
    }
  }

  protected updateQuery(event: Event): void {
    const input = event.target;
    if (input instanceof HTMLInputElement) {
      this.query.set(input.value);
      this.visibleLimit.set(PAGE_SIZE);
    }
  }

  protected updateGenre(event: Event): void {
    const select = event.target;
    if (select instanceof HTMLSelectElement) {
      this.selectedGenre.set(select.value);
      this.visibleLimit.set(PAGE_SIZE);
    }
  }

  protected showMore(): void {
    this.visibleLimit.update((limit) => limit + PAGE_SIZE);
  }

  protected retry(): void {
    this.reload.next();
  }
}
