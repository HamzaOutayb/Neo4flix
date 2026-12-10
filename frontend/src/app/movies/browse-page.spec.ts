import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { authTokenInterceptor } from '../auth/auth-token.interceptor';
import { BrowsePage } from './browse-page';
import type { Movie } from './movie';

const storageKey = 'neo4flix.session';

const movies: readonly Movie[] = [
  {
    id: 1,
    title: 'The Grand Adventure',
    year: '2024',
    released: '12 Jan 2024',
    runtime: '120 min',
    genre: ['Adventure'],
    actors: 'Alex Example',
    plot: 'A journey across the world.',
    poster: null,
    imdbRating: '8.1',
  },
  {
    id: 2,
    title: 'Quiet Drama',
    year: '2022',
    released: '04 Mar 2022',
    runtime: '98 min',
    genre: ['Drama'],
    actors: 'Sam Example',
    plot: 'A family story.',
    poster: null,
    imdbRating: null,
  },
];

function sessionToken(): string {
  const claims = btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 }));
  return `header.${claims}.signature`;
}

describe('BrowsePage', () => {
  beforeEach(async () => {
    sessionStorage.setItem(
      storageKey,
      JSON.stringify({ email: 'viewer@example.com', token: sessionToken() }),
    );
    await TestBed.configureTestingModule({
      imports: [BrowsePage],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authTokenInterceptor])),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    sessionStorage.removeItem(storageKey);
  });

  it('loads movies with the signed-in token and filters by title and genre', () => {
    const fixture = TestBed.createComponent(BrowsePage);
    fixture.detectChanges();

    const request = TestBed.inject(HttpTestingController).expectOne('/api/v1/movies');
    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('Authorization')).toMatch(/^Bearer header\./);
    request.flush(movies);
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelectorAll('.movie-card')).toHaveLength(2);
    expect(page.textContent).toContain('The Grand Adventure');

    const search = page.querySelector<HTMLInputElement>('#movie-search');
    if (!search) throw new Error('Movie search input was not rendered');
    search.value = 'grand';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(page.querySelectorAll('.movie-card')).toHaveLength(1);
    expect(page.textContent).toContain('The Grand Adventure');
    expect(page.textContent).not.toContain('Quiet Drama');

    search.value = '';
    search.dispatchEvent(new Event('input'));
    const genre = page.querySelector<HTMLSelectElement>('#genre-filter');
    if (!genre) throw new Error('Genre filter was not rendered');
    genre.value = 'Drama';
    genre.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(page.querySelectorAll('.movie-card')).toHaveLength(1);
    expect(page.textContent).toContain('Quiet Drama');
  });

  it('shows a recoverable error and retries the movie request', () => {
    const fixture = TestBed.createComponent(BrowsePage);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/v1/movies').flush('Unavailable', {
      status: 503,
      statusText: 'Service Unavailable',
    });
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.textContent).toContain('We couldn’t load the movies');
    page.querySelector<HTMLButtonElement>('button')?.click();
    fixture.detectChanges();

    http.expectOne('/api/v1/movies').flush(movies);
    fixture.detectChanges();
    expect(page.querySelectorAll('.movie-card')).toHaveLength(2);
  });
});
