package com.api.movie.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import com.api.movie.dto.MovieRequest;
import com.api.movie.dto.MovieResponse;
import com.api.movie.model.Genre;
import com.api.movie.model.Movie;
import com.api.movie.repository.GenreRepository;
import com.api.movie.repository.MovieRepository;

class MovieServiceTest {

	private MovieRepository movieRepository;
	private GenreRepository genreRepository;
	private MovieService movieService;
	private Map<String, Genre> genres;

	@BeforeEach
	void setUp() {
		movieRepository = org.mockito.Mockito.mock(MovieRepository.class);
		genreRepository = org.mockito.Mockito.mock(GenreRepository.class);
		genres = new HashMap<>();
		when(genreRepository.findByNameIgnoreCase(anyString())).thenAnswer(invocation ->
				Optional.ofNullable(genres.get(((String) invocation.getArgument(0)).toLowerCase())));
		when(genreRepository.save(any(Genre.class))).thenAnswer(invocation -> {
			Genre genre = invocation.getArgument(0);
			genres.put(genre.getName().toLowerCase(), genre);
			return genre;
		});
		when(movieRepository.save(any(Movie.class))).thenAnswer(invocation -> invocation.getArgument(0));
		movieService = new MovieService(movieRepository, genreRepository);
	}

	@Test
	void createsMovieAndReusesGenreNodes() {
		MovieRequest request = request("New title", "Drama, Drama", "2024");

		MovieResponse response = movieService.create(request);

		assertEquals("New title", response.title());
		assertEquals("2024", response.released());
		assertEquals(java.util.List.of("Drama"), response.genre());
		assertEquals(1, genres.size());
		verify(movieRepository).save(any(Movie.class));
	}

	@Test
	void updatesMovieAndReplacesItsGenres() {
		Movie existing = new Movie();
		existing.setGenres(java.util.Set.of(new Genre("Comedy")));
		when(movieRepository.findById(7L)).thenReturn(Optional.of(existing));

		MovieResponse response = movieService.update(7L, request("Updated", "Mystery", "2025"));

		ArgumentCaptor<Movie> saved = ArgumentCaptor.forClass(Movie.class);
		verify(movieRepository).save(saved.capture());
		assertEquals("Updated", saved.getValue().getTitle());
		assertEquals(java.util.Set.of("Mystery"),
				response.genre().stream().collect(java.util.stream.Collectors.toSet()));
	}

	@Test
	void deletesExistingMovie() {
		Movie existing = new Movie();
		when(movieRepository.findById(7L)).thenReturn(Optional.of(existing));

		movieService.delete(7L);

		verify(movieRepository).delete(existing);
	}

	@Test
	void doesNotDeleteMissingMovie() {
		when(movieRepository.findById(7L)).thenReturn(Optional.empty());

		assertThrows(org.springframework.web.server.ResponseStatusException.class,
				() -> movieService.delete(7L));

		verify(movieRepository, never()).delete(any(Movie.class));
	}

	private MovieRequest request(String title, String genre, String released) {
		return new MovieRequest(title, null, null, released, null, genre, null, null, null, null,
				null, null, null, null, null, null, null, null);
	}
}
