package com.api.recommendation.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.api.recommendation.dto.MovieRecommendation;
import com.api.recommendation.service.RecommendationService;

@RestController
@RequestMapping("/api/v1/recommendations")
public class RecommendationController {

	private final RecommendationService recommendationService;

	public RecommendationController(RecommendationService recommendationService) {
		this.recommendationService = recommendationService;
	}

	@GetMapping
	public List<MovieRecommendation> getRecommendations(@AuthenticationPrincipal Jwt jwt) {
		return recommendationService.getRecommendations(userId(jwt));
	}

	private String userId(Jwt jwt) {
		Object id = jwt.getClaims().get("id");
		if (id == null || id.toString().isBlank()) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "The session has no user ID");
		}
		return id.toString();
	}
}
