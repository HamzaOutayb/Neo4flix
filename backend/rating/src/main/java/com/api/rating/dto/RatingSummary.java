package com.api.rating.dto;

public record RatingSummary(
		double averageRating,
		long ratingCount,
		Integer userRating) {
}
