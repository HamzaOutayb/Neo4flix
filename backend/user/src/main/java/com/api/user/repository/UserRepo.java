package com.api.user.repository;

import java.util.Optional;

import org.springframework.data.neo4j.repository.Neo4jRepository;

import com.api.user.model.User;

public interface UserRepo extends Neo4jRepository<User, Long> {

	boolean existsByEmailIgnoreCase(String email);

	boolean existsByUsernameIgnoreCase(String username);

	Optional<User> findByEmailIgnoreCase(String email);

	Optional<User> findByLoginChallengeId(String loginChallengeId);
}