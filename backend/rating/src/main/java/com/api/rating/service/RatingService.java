package com.api.rating.service;

import java.time.Instant;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.api.rating.dto.RatingSummary;
import com.api.rating.model.MovieReference;
import com.api.rating.model.Rating;
import com.api.rating.repository.MovieRepository;
import com.api.rating.repository.RatingRepository;
import com.api.rating.repository.RatingSummaryProjection;

@Service
public class RatingService {

	private final MovieRepository movieRepository;
	private final RatingRepository ratingRepository;

	public RatingService(MovieRepository movieRepository, RatingRepository ratingRepository) {
		this.movieRepository = movieRepository;
		this.ratingRepository = ratingRepository;
	}

	@Transactional(readOnly = true)
	public RatingSummary getSummary(Long movieId, String userId) {
		requireMovie(movieId);
		return ratingRepository.findSummary(movieId, ratingId(userId, movieId))
				.map(this::toSummary)
				.orElseGet(() -> new RatingSummary(0, 0, null));
	}

	@Transactional
	public RatingSummary rate(Long movieId, String userId, Integer score) {
		if (score == null || score < 1 || score > 5) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Rating must be from 1 to 5 stars");
		}

		MovieReference movie = requireMovie(movieId);
		String id = ratingId(userId, movieId);
		Rating rating = ratingRepository.findById(id)
				.orElseGet(() -> new Rating(id, userId, movieId, movie));
		rating.setMovie(movie);
		rating.setScore(score);
		rating.setUpdatedAt(Instant.now());
		ratingRepository.save(rating);
		return getSummary(movieId, userId);
	}

	private MovieReference requireMovie(Long movieId) {
		return movieRepository.findById(movieId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Movie not found"));
	}

	private String ratingId(String userId, Long movieId) {
		return userId + ":" + movieId;
	}

	private RatingSummary toSummary(RatingSummaryProjection summary) {
		return new RatingSummary(
				summary.averageRating() == null ? 0 : summary.averageRating(),
				summary.ratingCount() == null ? 0 : summary.ratingCount(),
				summary.userRating());
	}
}
