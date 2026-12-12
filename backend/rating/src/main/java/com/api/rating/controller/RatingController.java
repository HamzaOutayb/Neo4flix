package com.api.rating.controller;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.api.rating.dto.RatingRequest;
import com.api.rating.dto.RatingSummary;
import com.api.rating.service.RatingService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/ratings/movies")
public class RatingController {

	private final RatingService ratingService;

	public RatingController(RatingService ratingService) {
		this.ratingService = ratingService;
	}

	@GetMapping("/{movieId}")
	public RatingSummary getSummary(
			@PathVariable Long movieId,
			@AuthenticationPrincipal Jwt jwt) {
		return ratingService.getSummary(movieId, userId(jwt));
	}

	@PostMapping("/{movieId}")
	public RatingSummary rate(
			@PathVariable Long movieId,
			@Valid @RequestBody RatingRequest request,
			@AuthenticationPrincipal Jwt jwt) {
		return ratingService.rate(movieId, userId(jwt), request.score());
	}

	private String userId(Jwt jwt) {
		Object id = jwt.getClaims().get("id");
		if (id == null || id.toString().isBlank()) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "The session has no user ID");
		}
		return id.toString();
	}
}
