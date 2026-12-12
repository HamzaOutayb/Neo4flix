package com.api.recommendation.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.api.recommendation.dto.MovieRecommendation;
import com.api.recommendation.repository.RecommendationRepository;

@Service
public class RecommendationService {

	private final RecommendationRepository recommendationRepository;

	public RecommendationService(RecommendationRepository recommendationRepository) {
		this.recommendationRepository = recommendationRepository;
	}

	@Transactional(readOnly = true)
	public List<MovieRecommendation> getRecommendations(String userId) {
		return recommendationRepository.findRecommendations(userId);
	}
}
