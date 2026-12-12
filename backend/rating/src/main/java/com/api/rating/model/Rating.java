package com.api.rating.model;

import java.time.Instant;

import org.springframework.data.neo4j.core.schema.Id;
import org.springframework.data.neo4j.core.schema.Node;
import org.springframework.data.neo4j.core.schema.Relationship;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Node("Rating")
@Getter
@Setter
@NoArgsConstructor
public class Rating {

	@Id
	private String id;
	private String userId;
	private Long movieId;
	private Integer score;
	private Instant updatedAt;

	@Relationship(type = "RATES")
	private MovieReference movie;

	public Rating(String id, String userId, Long movieId, MovieReference movie) {
		this.id = id;
		this.userId = userId;
		this.movieId = movieId;
		this.movie = movie;
	}
}
