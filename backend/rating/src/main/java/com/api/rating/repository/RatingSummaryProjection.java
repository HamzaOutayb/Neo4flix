package com.api.rating.repository;

public record RatingSummaryProjection(
		Double averageRating,
		Long ratingCount,
		Integer userRating) {
}
