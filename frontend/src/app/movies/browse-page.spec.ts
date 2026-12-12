import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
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

function sessionToken(role = 'USER'): string {
  const claims = btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600, role }));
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

  it('loads the recommendation endpoint with the signed-in token', () => {
    TestBed.overrideProvider(ActivatedRoute, {
      useValue: { snapshot: { data: { recommendations: true } } },
    });
    const fixture = TestBed.createComponent(BrowsePage);
    fixture.detectChanges();

    const request = TestBed.inject(HttpTestingController).expectOne('/api/v1/recommendations');
    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('Authorization')).toMatch(/^Bearer header\./);
    request.flush(movies);
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('h1')?.textContent).toContain('Recommendations');
    expect(page.querySelectorAll('.movie-card')).toHaveLength(2);
  });

  it('opens movie details and saves the signed-in user rating', () => {
    const fixture = TestBed.createComponent(BrowsePage);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/v1/movies').flush(movies);
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    page.querySelector<HTMLButtonElement>('.movie-card__open')?.click();
    fixture.detectChanges();

    const summaryRequest = http.expectOne('/api/v1/ratings/movies/1');
    expect(summaryRequest.request.method).toBe('GET');
    summaryRequest.flush({ averageRating: 4.2, ratingCount: 5, userRating: null });
    fixture.detectChanges();
    expect(page.textContent).toContain('The Grand Adventure');
    expect(page.textContent).toContain('4.2 / 5');

    page.querySelector<HTMLButtonElement>('[aria-label="Rate 4 out of 5 stars"]')?.click();
    fixture.detectChanges();
    const saveButton = [...page.querySelectorAll<HTMLButtonElement>('button')].find((button) =>
      button.textContent?.includes('Save my rating'),
    );
    saveButton?.click();

    const ratingRequest = http.expectOne('/api/v1/ratings/movies/1');
    expect(ratingRequest.request.method).toBe('POST');
    expect(ratingRequest.request.body).toEqual({ score: 4 });
    expect(ratingRequest.request.headers.get('Authorization')).toMatch(/^Bearer header\./);
    ratingRequest.flush({ averageRating: 4.2, ratingCount: 6, userRating: 4 });
    fixture.detectChanges();
    expect(page.textContent).toContain('Your rating has been saved.');
    expect(page.textContent).toContain('Your current rating: 4 out of 5');
  });

  it('lets admins create, update, and delete movies', () => {
    sessionStorage.setItem(
      storageKey,
      JSON.stringify({ email: 'admin@example.com', token: sessionToken('ADMIN') }),
    );
    const fixture = TestBed.createComponent(BrowsePage);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/v1/movies').flush(movies);
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.textContent).toContain('Add movie');
    page.querySelector<HTMLButtonElement>('.admin-toolbar button')?.click();
    fixture.detectChanges();
    const formInputs = page.querySelectorAll<HTMLInputElement>('.movie-form__field input');
    const titleInput = formInputs[0];
    const genreInput = formInputs[5];
    if (!titleInput || !genreInput) throw new Error('Admin movie form was not rendered');
    titleInput.value = 'New Film';
    titleInput.dispatchEvent(new Event('input', { bubbles: true }));
    genreInput.value = 'Drama';
    genreInput.dispatchEvent(new Event('input', { bubbles: true }));
    page.querySelector<HTMLButtonElement>('.movie-form button[type="submit"]')?.click();

    const createRequest = http.expectOne('/api/v1/movies');
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toMatchObject({ title: 'New Film', genre: 'Drama' });
    const createdMovie = { ...movies[0], id: 3, title: 'New Film', genre: ['Drama'] };
    createRequest.flush(createdMovie);
    fixture.detectChanges();
    http.expectOne('/api/v1/movies').flush([...movies, createdMovie]);
    fixture.detectChanges();
    expect(page.textContent).toContain('New Film');

    const firstMovieCard = page.querySelector<HTMLElement>('.movie-card');
    firstMovieCard?.querySelector<HTMLButtonElement>('.movie-card__admin-actions .button--outline')?.click();
    fixture.detectChanges();
    const editTitle = page.querySelector<HTMLInputElement>('.movie-form__field input');
    if (!editTitle) throw new Error('Admin edit form was not rendered');
    editTitle.value = 'Updated Film';
    editTitle.dispatchEvent(new Event('input', { bubbles: true }));
    page.querySelector<HTMLButtonElement>('.movie-form button[type="submit"]')?.click();

    const updateRequest = http.expectOne('/api/v1/movies/1');
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.body.title).toBe('Updated Film');
    updateRequest.flush({ ...movies[0], title: 'Updated Film' });
    fixture.detectChanges();
    http.expectOne('/api/v1/movies').flush([{ ...movies[0], title: 'Updated Film' }, movies[1], createdMovie]);
    fixture.detectChanges();

    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const createdCard = [...page.querySelectorAll<HTMLElement>('.movie-card')].find((card) =>
      card.textContent?.includes('New Film'),
    );
    createdCard?.querySelector<HTMLButtonElement>('.button--danger')?.click();
    const deleteRequest = http.expectOne('/api/v1/movies/3');
    expect(deleteRequest.request.method).toBe('DELETE');
    deleteRequest.flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();
    http.expectOne('/api/v1/movies').flush([
      { ...movies[0], title: 'Updated Film' },
      movies[1],
    ]);
    fixture.detectChanges();
    expect(page.textContent).not.toContain('New Film');
    confirmSpy.mockRestore();
  });
});
