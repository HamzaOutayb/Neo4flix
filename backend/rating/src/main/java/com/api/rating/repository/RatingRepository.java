package com.api.rating.repository;

import java.util.Optional;

import org.springframework.data.neo4j.repository.Neo4jRepository;
import org.springframework.data.neo4j.repository.query.Query;
import org.springframework.data.repository.query.Param;

import com.api.rating.model.Rating;

public interface RatingRepository extends Neo4jRepository<Rating, String> {

	@Query("""
			MATCH (m:Movie)
			WHERE id(m) = $movieId
			OPTIONAL MATCH (r:Rating)-[:RATES]->(m)
			WITH m, avg(r.score) AS averageRating, count(r) AS ratingCount
			OPTIONAL MATCH (mine:Rating {id: $ratingId})
			RETURN averageRating AS averageRating,
				ratingCount AS ratingCount,
				mine.score AS userRating
			""")
	Optional<RatingSummaryProjection> findSummary(
			@Param("movieId") Long movieId,
			@Param("ratingId") String ratingId);
}
