package com.api.movie.dto;

import java.util.List;

import com.api.movie.model.Movie;

public record MovieResponse(
		Long id,
		String title,
		String year,
		String rated,
		String released,
		String runtime,
		List<String> genre,
		String director,
		String writer,
		String actors,
		String plot,
		String language,
		String country,
		String awards,
		String poster,
		String metascore,
		String imdbRating,
		String imdbVotes,
		String imdbId,
		String type) {

	public static MovieResponse from(Movie movie) {
		return new MovieResponse(
				movie.getId(),
				movie.getTitle(),
				movie.getYear(),
				movie.getRated(),
				movie.getReleased(),
				movie.getRuntime(),
				movie.getGenres().stream().map(genre -> genre.getName()).sorted().toList(),
				movie.getDirector(),
				movie.getWriter(),
				movie.getActors(),
				movie.getPlot(),
				movie.getLanguage(),
				movie.getCountry(),
				movie.getAwards(),
				movie.getPoster(),
				movie.getMetascore(),
				movie.getImdbRating(),
				movie.getImdbVotes(),
				movie.getImdbId(),
				movie.getType());
	}
}
