package com.api.movie.dto;

import jakarta.validation.constraints.NotBlank;

public record MovieRequest(
		@NotBlank String title,
		String year,
		String rated,
		String released,
		String runtime,
		@NotBlank String genre,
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
		String imdbId) {
}
