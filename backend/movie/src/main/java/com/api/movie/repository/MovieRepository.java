package com.api.movie.repository;

import org.springframework.data.neo4j.repository.Neo4jRepository;

import com.api.movie.model.Movie;

public interface MovieRepository extends Neo4jRepository<Movie, Long> {
}
