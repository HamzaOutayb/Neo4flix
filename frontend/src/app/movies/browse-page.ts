import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, merge, of, startWith, Subject, switchMap } from 'rxjs';
import { Icon } from '../shared/icon';
import { MovieCatalogService } from './movie-catalog.service';
import type { Movie } from './movie';

type BrowseState =
  | { readonly kind: 'loading' }
  | { readonly kind: 'ready'; readonly movies: readonly Movie[] }
  | { readonly kind: 'error'; readonly message: string; readonly needsSignIn: boolean };

const PAGE_SIZE = 24;

function errorMessage(error: unknown): { message: string; needsSignIn: boolean } {
  if (error instanceof HttpErrorResponse && error.status === 401) {
    return {
      message: 'Your session expired. Sign in again to browse the movie catalog.',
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
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './browse-page.html',
  styleUrl: './browse-page.css',
})
export class BrowsePage {
  private readonly catalog = inject(MovieCatalogService);
  private readonly reload = new Subject<void>();

  protected readonly query = signal('');
  protected readonly selectedGenre = signal('');
  protected readonly visibleLimit = signal(PAGE_SIZE);
  protected readonly skeletonCards = Array.from({ length: 8 });
  protected readonly state = toSignal(
    merge(of(undefined), this.reload).pipe(
      switchMap(() =>
        this.catalog.list().pipe(
          map((movies): BrowseState => ({ kind: 'ready', movies })),
          startWith({ kind: 'loading' } as BrowseState),
          catchError((error: unknown) => {
            const failure = errorMessage(error);
            return of<BrowseState>({
              kind: 'error',
              message: failure.message,
              needsSignIn: failure.needsSignIn,
            });
          }),
        ),
      ),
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
