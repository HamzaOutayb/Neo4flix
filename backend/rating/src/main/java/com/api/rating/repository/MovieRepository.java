package com.api.rating.repository;

import org.springframework.data.neo4j.repository.Neo4jRepository;

import com.api.rating.model.MovieReference;

public interface MovieRepository extends Neo4jRepository<MovieReference, Long> {
}
