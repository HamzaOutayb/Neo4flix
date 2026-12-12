package com.api.recommendation.repository;

import java.util.List;

import org.neo4j.driver.Record;
import org.neo4j.driver.Value;
import org.springframework.data.neo4j.core.Neo4jClient;
import org.springframework.stereotype.Repository;

import com.api.recommendation.dto.MovieRecommendation;

@Repository
public class RecommendationRepository {

	private static final String RECOMMENDATIONS_QUERY = """
			MATCH (mine:Rating {userId: $userId})
			WITH collect(DISTINCT mine.movieId) AS ratedMovieIds
			MATCH (neighbor:Rating)
			WHERE neighbor.userId <> $userId
				AND neighbor.movieId IN ratedMovieIds
			WITH ratedMovieIds, collect(DISTINCT neighbor.userId) AS neighborIds
			MATCH (recommendation:Rating)
			WHERE recommendation.userId IN neighborIds
				AND recommendation.score >= 4
				AND NOT recommendation.movieId IN ratedMovieIds
			WITH recommendation.movieId AS movieId,
				count(DISTINCT recommendation.userId) AS neighborCount,
				avg(recommendation.score) AS averageScore
			MATCH (movie:Movie)
			WHERE id(movie) = movieId
			OPTIONAL MATCH (movie)-[:IN_GENRE]->(genre:Genre)
			RETURN id(movie) AS id,
				toString(movie.title) AS title,
				toString(movie.year) AS year,
				toString(movie.rated) AS rated,
				toString(movie.released) AS released,
				toString(movie.runtime) AS runtime,
				collect(DISTINCT toString(genre.name)) AS genre,
				toString(movie.director) AS director,
				toString(movie.writer) AS writer,
				toString(movie.actors) AS actors,
				toString(movie.plot) AS plot,
				toString(movie.language) AS language,
				toString(movie.country) AS country,
				toString(movie.awards) AS awards,
				toString(movie.poster) AS poster,
				toString(movie.metascore) AS metascore,
				toString(movie.imdbRating) AS imdbRating,
				toString(movie.imdbVotes) AS imdbVotes,
				toString(movie.imdbId) AS imdbId,
				toString(movie.type) AS type,
				neighborCount AS neighborCount,
				averageScore AS averageScore
			ORDER BY neighborCount DESC, averageScore DESC, title ASC
			""";

	private final Neo4jClient neo4jClient;

	public RecommendationRepository(Neo4jClient neo4jClient) {
		this.neo4jClient = neo4jClient;
	}

	public List<MovieRecommendation> findRecommendations(String userId) {
		return neo4jClient.query(RECOMMENDATIONS_QUERY)
				.bind(userId).to("userId")
				.fetchAs(MovieRecommendation.class)
				.mappedBy((typeSystem, record) -> toRecommendation(record))
				.all()
				.stream()
				.toList();
	}

	private MovieRecommendation toRecommendation(Record record) {
		return new MovieRecommendation(
				record.get("id").asLong(),
				stringValue(record, "title"),
				stringValue(record, "year"),
				stringValue(record, "rated"),
				stringValue(record, "released"),
				stringValue(record, "runtime"),
				record.get("genre").asList(Value::asString),
				stringValue(record, "director"),
				stringValue(record, "writer"),
				stringValue(record, "actors"),
				stringValue(record, "plot"),
				stringValue(record, "language"),
				stringValue(record, "country"),
				stringValue(record, "awards"),
				stringValue(record, "poster"),
				stringValue(record, "metascore"),
				stringValue(record, "imdbRating"),
				stringValue(record, "imdbVotes"),
				stringValue(record, "imdbId"),
				stringValue(record, "type"));
	}

	private String stringValue(Record record, String field) {
		Value value = record.get(field);
		return value.isNull() ? null : value.asString();
	}
}
