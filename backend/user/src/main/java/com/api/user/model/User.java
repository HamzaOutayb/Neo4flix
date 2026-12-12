package com.api.user.model;

import java.time.Instant;

import org.springframework.data.neo4j.core.schema.GeneratedValue;
import org.springframework.data.neo4j.core.schema.Id;
import org.springframework.data.neo4j.core.schema.Node;

import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Node("User")
@Getter
@Setter
@NoArgsConstructor
public class User {

	@Id
	@GeneratedValue
	private Long id;

	private String email;
	private String username;
	private String role = "USER";

	@JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
	private String password;

	@JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
	private String loginChallengeId;

	@JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
	private String loginCodeHash;

	@JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
	private Instant loginCodeExpiresAt;

	@JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
	private int loginCodeAttemptsRemaining;
}