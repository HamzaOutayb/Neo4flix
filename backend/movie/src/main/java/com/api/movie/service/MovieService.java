package com.api.movie.service;

import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.api.movie.dto.MovieRequest;
import com.api.movie.dto.MovieResponse;
import com.api.movie.model.Genre;
import com.api.movie.model.Movie;
import com.api.movie.repository.GenreRepository;
import com.api.movie.repository.MovieRepository;

@Service
public class MovieService {

	private final MovieRepository movieRepository;
	private final GenreRepository genreRepository;

	public MovieService(MovieRepository movieRepository, GenreRepository genreRepository) {
		this.movieRepository = movieRepository;
		this.genreRepository = genreRepository;
	}

	@Transactional(readOnly = true)
	public List<MovieResponse> findAll() {
		return movieRepository.findAll().stream().map(MovieResponse::from).toList();
	}

	@Transactional(readOnly = true)
	public MovieResponse findById(Long id) {
		return MovieResponse.from(requireMovie(id));
	}

	@Transactional
	public MovieResponse create(MovieRequest request) {
		Movie movie = new Movie();
		apply(request, movie);
		return MovieResponse.from(movieRepository.save(movie));
	}

	@Transactional
	public MovieResponse update(Long id, MovieRequest request) {
		Movie movie = requireMovie(id);
		apply(request, movie);
		return MovieResponse.from(movieRepository.save(movie));
	}

	@Transactional
	public void delete(Long id) {
		movieRepository.delete(requireMovie(id));
	}

	private Movie requireMovie(Long id) {
		return movieRepository.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Movie not found"));
	}

	private void apply(MovieRequest request, Movie movie) {
		movie.setTitle(request.title().trim());
		movie.setYear(clean(request.year()));
		movie.setRated(clean(request.rated()));
		movie.setReleased(clean(request.released()));
		movie.setRuntime(clean(request.runtime()));
		movie.setGenres(resolveGenres(request.genre()));
		movie.setDirector(clean(request.director()));
		movie.setWriter(clean(request.writer()));
		movie.setActors(clean(request.actors()));
		movie.setPlot(clean(request.plot()));
		movie.setLanguage(clean(request.language()));
		movie.setCountry(clean(request.country()));
		movie.setAwards(clean(request.awards()));
		movie.setPoster(clean(request.poster()));
		movie.setMetascore(clean(request.metascore()));
		movie.setImdbRating(clean(request.imdbRating()));
		movie.setImdbVotes(clean(request.imdbVotes()));
		movie.setImdbId(clean(request.imdbId()));
		movie.setType("movie");
	}

	private Set<Genre> resolveGenres(String genreNames) {
		Set<Genre> genres = new LinkedHashSet<>();
		Arrays.stream(genreNames.split(","))
				.map(String::trim)
				.filter(name -> !name.isEmpty())
				.map(name -> genreRepository.findByNameIgnoreCase(name)
						.orElseGet(() -> genreRepository.save(new Genre(name))))
				.forEach(genres::add);
		return genres;
	}

	private String clean(String value) {
		if (value == null || value.isBlank() || "N/A".equalsIgnoreCase(value.trim())) {
			return null;
		}
		return value.trim();
	}
}
