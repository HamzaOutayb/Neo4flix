package com.api.rating.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import com.api.rating.dto.RatingSummary;
import com.api.rating.model.MovieReference;
import com.api.rating.model.Rating;
import com.api.rating.repository.MovieRepository;
import com.api.rating.repository.RatingRepository;
import com.api.rating.repository.RatingSummaryProjection;

class RatingServiceTest {

	private MovieRepository movieRepository;
	private RatingRepository ratingRepository;
	private RatingService ratingService;

	@BeforeEach
	void setUp() {
		movieRepository = org.mockito.Mockito.mock(MovieRepository.class);
		ratingRepository = org.mockito.Mockito.mock(RatingRepository.class);
		ratingService = new RatingService(movieRepository, ratingRepository);
	}

	@Test
	void savesOneRatingPerUserAndReturnsItsSummary() {
		MovieReference movie = new MovieReference(7L);
		when(movieRepository.findById(7L)).thenReturn(Optional.of(movie));
		when(ratingRepository.findById("42:7")).thenReturn(Optional.empty());
		when(ratingRepository.save(any(Rating.class))).thenAnswer(invocation -> invocation.getArgument(0));
		when(ratingRepository.findSummary(7L, "42:7")).thenReturn(Optional.of(summary(4.5, 2L, 5)));

		RatingSummary result = ratingService.rate(7L, "42", 5);

		ArgumentCaptor<Rating> saved = ArgumentCaptor.forClass(Rating.class);
		verify(ratingRepository).save(saved.capture());
		assertEquals("42:7", saved.getValue().getId());
		assertEquals(5, saved.getValue().getScore());
		assertEquals(movie, saved.getValue().getMovie());
		assertEquals(new RatingSummary(4.5, 2, 5), result);
	}

	@Test
	void updatesTheExistingRatingForTheSameUserAndMovie() {
		MovieReference movie = new MovieReference(7L);
		Rating existing = new Rating("42:7", "42", 7L, movie);
		existing.setScore(2);
		when(movieRepository.findById(7L)).thenReturn(Optional.of(movie));
		when(ratingRepository.findById("42:7")).thenReturn(Optional.of(existing));
		when(ratingRepository.save(any(Rating.class))).thenAnswer(invocation -> invocation.getArgument(0));
		when(ratingRepository.findSummary(7L, "42:7")).thenReturn(Optional.of(summary(4.0, 1L, 5)));

		RatingSummary result = ratingService.rate(7L, "42", 5);

		ArgumentCaptor<Rating> saved = ArgumentCaptor.forClass(Rating.class);
		verify(ratingRepository).save(saved.capture());
		assertEquals(existing, saved.getValue());
		assertEquals(5, saved.getValue().getScore());
		assertEquals(1, result.ratingCount());
	}

	@Test
	void rejectsRatingsOutsideOneToFiveStars() {
		assertThrows(org.springframework.web.server.ResponseStatusException.class,
				() -> ratingService.rate(7L, "42", 6));

		verify(movieRepository, never()).findById(7L);
		verify(ratingRepository, never()).save(any(Rating.class));
	}

	@Test
	void rejectsRatingsForMissingMovies() {
		when(movieRepository.findById(7L)).thenReturn(Optional.empty());

		assertThrows(org.springframework.web.server.ResponseStatusException.class,
				() -> ratingService.rate(7L, "42", 4));

		verify(ratingRepository, never()).save(any(Rating.class));
	}

	private RatingSummaryProjection summary(double average, long count, Integer userRating) {
		return new RatingSummaryProjection(average, count, userRating);
	}
}
