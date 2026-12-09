package com.api.user.service;

import java.util.Locale;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.api.user.dto.RegisterRequest;
import com.api.user.dto.RegisterResponse;
import com.api.user.model.User;
import com.api.user.repository.UserRepo;

@Service
public class AuthService {

	private final UserRepo userRepo;
	private final PasswordEncoder passwordEncoder;
	private final JwtTokenService jwtTokenService;

	public AuthService(UserRepo userRepo, PasswordEncoder passwordEncoder, JwtTokenService jwtTokenService) {
		this.userRepo = userRepo;
		this.passwordEncoder = passwordEncoder;
		this.jwtTokenService = jwtTokenService;
	}

	public RegisterResponse register(RegisterRequest request) {
		if (request == null) {
			throw new IllegalArgumentException("Registration request is required");
		}
		String email = request.email();
		String username = request.username();
		String password = request.password();
		if (email == null || email.isBlank()) {
			throw new IllegalArgumentException("Email is required");
		}
		if (username == null || username.isBlank()) {
			throw new IllegalArgumentException("Username is required");
		}
		validatePassword(password);

		String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
		String normalizedUsername = username.trim();
		if (userRepo.existsByEmailIgnoreCase(normalizedEmail)) {
			throw new DuplicateUserException("Email already exists");
		}
		if (userRepo.existsByUsernameIgnoreCase(normalizedUsername)) {
			throw new DuplicateUserException("Username already exists");
		}

		User user = new User();
		user.setEmail(normalizedEmail);
		user.setUsername(normalizedUsername);
		user.setPassword(passwordEncoder.encode(password));
		User savedUser = userRepo.save(user);
		return new RegisterResponse(jwtTokenService.createToken(savedUser));
	}

	private static void validatePassword(String password) {
		if (password == null) {
			throw weakPassword();
		}
		int[] codePoints = password.codePoints().toArray();
		boolean hasUppercase = false;
		boolean hasSymbol = false;
		for (int codePoint : codePoints) {
			hasUppercase |= Character.isUpperCase(codePoint);
			hasSymbol |= isSymbol(codePoint);
		}
		if (codePoints.length < 8 || !hasUppercase || !hasSymbol) {
			throw weakPassword();
		}
	}

	private static boolean isSymbol(int codePoint) {
		return switch (Character.getType(codePoint)) {
			case Character.CONNECTOR_PUNCTUATION,
					Character.DASH_PUNCTUATION,
					Character.START_PUNCTUATION,
					Character.END_PUNCTUATION,
					Character.INITIAL_QUOTE_PUNCTUATION,
					Character.FINAL_QUOTE_PUNCTUATION,
					Character.OTHER_PUNCTUATION,
					Character.MATH_SYMBOL,
					Character.CURRENCY_SYMBOL,
					Character.MODIFIER_SYMBOL,
					Character.OTHER_SYMBOL -> true;
			default -> false;
		};
	}

	private static IllegalArgumentException weakPassword() {
		return new IllegalArgumentException(
				"Password must be at least 8 characters long and include an uppercase letter and a symbol");
	}
}