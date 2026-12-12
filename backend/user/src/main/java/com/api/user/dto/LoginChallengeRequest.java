package com.api.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record LoginChallengeRequest(
		@NotBlank String challengeId,
		@NotBlank @Pattern(regexp = "\\d{6}") String code) {
}
