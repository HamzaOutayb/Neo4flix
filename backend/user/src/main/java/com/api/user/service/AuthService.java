package com.api.user.service;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Locale;

import org.springframework.mail.MailException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.api.user.dto.LoginChallengeRequest;
import com.api.user.dto.LoginChallengeResponse;
import com.api.user.dto.LoginRequest;
import com.api.user.dto.LoginResponse;
import com.api.user.dto.RegisterRequest;
import com.api.user.dto.RegisterResponse;
import com.api.user.model.User;
import com.api.user.repository.UserRepo;

@Service
public class AuthService {

	private static final Duration LOGIN_CODE_LIFETIME = Duration.ofMinutes(5);
	private static final int LOGIN_CODE_MAX_ATTEMPTS = 5;
	private static final SecureRandom SECURE_RANDOM = new SecureRandom();

	private final UserRepo userRepo;
	private final PasswordEncoder passwordEncoder;
	private final JwtTokenService jwtTokenService;
	private final LoginCodeEmailService loginCodeEmailService;

	public AuthService(
			UserRepo userRepo,
			PasswordEncoder passwordEncoder,
			JwtTokenService jwtTokenService,
			LoginCodeEmailService loginCodeEmailService) {
		this.userRepo = userRepo;
		this.passwordEncoder = passwordEncoder;
		this.jwtTokenService = jwtTokenService;
		this.loginCodeEmailService = loginCodeEmailService;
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
		userRepo.save(user);
		return new RegisterResponse("Account created. Please sign in to continue.");
	}

	public LoginResponse login(LoginRequest request) {
		if (request == null || request.email() == null || request.email().isBlank()
				|| request.password() == null || request.password().isBlank()) {
			throw new IllegalArgumentException("Email and password are required");
		}

		String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);
		User user = userRepo.findByEmailIgnoreCase(normalizedEmail)
				.orElseThrow(InvalidCredentialsException::new);
		if (user.getPassword() == null || !passwordEncoder.matches(request.password(), user.getPassword())) {
			throw new InvalidCredentialsException();
		}

		String challengeId = randomUrlSafeValue(32);
		String code = String.format(Locale.ROOT, "%06d", SECURE_RANDOM.nextInt(1_000_000));
		user.setLoginChallengeId(challengeId);
		user.setLoginCodeHash(passwordEncoder.encode(code));
		user.setLoginCodeExpiresAt(Instant.now().plus(LOGIN_CODE_LIFETIME));
		user.setLoginCodeAttemptsRemaining(LOGIN_CODE_MAX_ATTEMPTS);
		userRepo.save(user);

		try {
			loginCodeEmailService.sendLoginCode(normalizedEmail, code);
		} catch (MailException exception) {
			clearLoginChallenge(user);
			userRepo.save(user);
			throw new LoginCodeDeliveryException(exception);
		}

		return new LoginResponse(challengeId);
	}

	public LoginChallengeResponse verifyLogin(LoginChallengeRequest request) {
		if (request == null || request.challengeId() == null || request.challengeId().isBlank()
				|| request.code() == null || !request.code().matches("\\d{6}")) {
			throw new InvalidLoginCodeException();
		}

		User user = userRepo.findByLoginChallengeId(request.challengeId())
				.orElseThrow(InvalidLoginCodeException::new);
		if (user.getLoginCodeExpiresAt() == null
				|| !user.getLoginCodeExpiresAt().isAfter(Instant.now())
				|| user.getLoginCodeAttemptsRemaining() <= 0) {
			clearLoginChallenge(user);
			userRepo.save(user);
			throw new InvalidLoginCodeException();
		}

		if (user.getLoginCodeHash() == null || !passwordEncoder.matches(request.code(), user.getLoginCodeHash())) {
			user.setLoginCodeAttemptsRemaining(user.getLoginCodeAttemptsRemaining() - 1);
			if (user.getLoginCodeAttemptsRemaining() == 0) {
				clearLoginChallenge(user);
			}
			userRepo.save(user);
			throw new InvalidLoginCodeException();
		}

		clearLoginChallenge(user);
		userRepo.save(user);
		return new LoginChallengeResponse(jwtTokenService.createToken(user));
	}

	private static void clearLoginChallenge(User user) {
		user.setLoginChallengeId(null);
		user.setLoginCodeHash(null);
		user.setLoginCodeExpiresAt(null);
		user.setLoginCodeAttemptsRemaining(0);
	}

	private static String randomUrlSafeValue(int byteCount) {
		byte[] value = new byte[byteCount];
		SECURE_RANDOM.nextBytes(value);
		return Base64.getUrlEncoder().withoutPadding().encodeToString(value);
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