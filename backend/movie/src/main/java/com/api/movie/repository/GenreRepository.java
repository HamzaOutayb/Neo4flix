package com.api.movie.repository;

import java.util.Optional;

import org.springframework.data.neo4j.repository.Neo4jRepository;

import com.api.movie.model.Genre;

public interface GenreRepository extends Neo4jRepository<Genre, Long> {

	Optional<Genre> findByNameIgnoreCase(String name);
}
