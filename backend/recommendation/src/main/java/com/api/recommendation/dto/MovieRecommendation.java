package com.api.recommendation.dto;

import java.util.List;

public record MovieRecommendation(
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
}
