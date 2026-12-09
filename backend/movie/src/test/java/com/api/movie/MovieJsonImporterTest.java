package com.api.movie;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.boot.DefaultApplicationArguments;

import com.api.movie.importer.MovieJsonImporter;
import com.api.movie.model.Genre;
import com.api.movie.model.Movie;
import com.api.movie.repository.GenreRepository;
import com.api.movie.repository.MovieRepository;
import com.fasterxml.jackson.databind.ObjectMapper;

class MovieJsonImporterTest {

	@Test
	void importsClasspathMoviesAndGenresWhenDatabaseIsEmpty() {
		MovieRepository movieRepository = org.mockito.Mockito.mock(MovieRepository.class);
		GenreRepository genreRepository = org.mockito.Mockito.mock(GenreRepository.class);
		Map<String, Genre> savedGenres = new HashMap<>();
		when(movieRepository.count()).thenReturn(0L);
		when(genreRepository.findByNameIgnoreCase(anyString())).thenAnswer(invocation ->
				Optional.ofNullable(savedGenres.get(
						((String) invocation.getArgument(0)).toLowerCase())));
		when(genreRepository.save(any(Genre.class)))
				.thenAnswer(invocation -> {
					Genre genre = invocation.getArgument(0);
					savedGenres.put(genre.getName().toLowerCase(), genre);
					return genre;
				});

		MovieJsonImporter importer = new MovieJsonImporter(movieRepository, genreRepository,
				new ObjectMapper());
		importer.run(new DefaultApplicationArguments(new String[0]));

		ArgumentCaptor<Movie> movieCaptor = ArgumentCaptor.forClass(Movie.class);
		verify(movieRepository, times(150)).save(movieCaptor.capture());
		assertFalse(movieCaptor.getAllValues().get(0).getGenres().isEmpty());
		verify(genreRepository, times(savedGenres.size())).save(any(Genre.class));
		assertTrue(savedGenres.size() > 0);
	}

	@Test
	void skipsClasspathImportWhenMoviesAlreadyExist() {
		MovieRepository movieRepository = org.mockito.Mockito.mock(MovieRepository.class);
		GenreRepository genreRepository = org.mockito.Mockito.mock(GenreRepository.class);
		when(movieRepository.count()).thenReturn(1L);

		MovieJsonImporter importer = new MovieJsonImporter(movieRepository, genreRepository,
				new ObjectMapper());
		importer.run(new DefaultApplicationArguments(new String[0]));

		verify(movieRepository, never()).save(any(Movie.class));
		verify(genreRepository, never()).save(any(Genre.class));
	}
}
