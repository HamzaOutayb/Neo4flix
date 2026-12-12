package com.api.user.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Optional;

import org.springframework.mail.MailSendException;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.api.user.dto.LoginRequest;
import com.api.user.dto.LoginChallengeRequest;
import com.api.user.dto.LoginChallengeResponse;
import com.api.user.dto.LoginResponse;
import com.api.user.dto.RegisterRequest;
import com.api.user.dto.RegisterResponse;
import com.api.user.model.User;
import com.api.user.repository.UserRepo;

class AuthServiceTests {

	private final UserRepo userRepo = org.mockito.Mockito.mock(UserRepo.class);
	private final PasswordEncoder passwordEncoder = PasswordEncoderFactories.createDelegatingPasswordEncoder();
	private final JwtTokenService jwtTokenService = org.mockito.Mockito.mock(JwtTokenService.class);
	private final LoginCodeEmailService loginCodeEmailService = org.mockito.Mockito.mock(LoginCodeEmailService.class);
	private final AuthService authService = new AuthService(userRepo, passwordEncoder, jwtTokenService, loginCodeEmailService);

	@Test
	void registerNormalizesIdentityAndStoresEncodedPassword() {
		when(userRepo.save(any(User.class))).thenAnswer(invocation -> {
			User user = invocation.getArgument(0);
			user.setId(1L);
			return user;
		});
		RegisterResponse response = authService.register(
				new RegisterRequest(" Alice@Example.com ", " Alice ", "Str0ng!Pass"));
		ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
		verify(userRepo).save(userCaptor.capture());
		User user = userCaptor.getValue();

		assertEquals("alice@example.com", user.getEmail());
		assertEquals("Alice", user.getUsername());
		assertEquals("USER", user.getRole());
		assertNotEquals("Str0ng!Pass", user.getPassword());
		assertTrue(passwordEncoder.matches("Str0ng!Pass", user.getPassword()));
		assertEquals("Account created. Please sign in to continue.", response.message());
		verify(jwtTokenService, never()).createToken(any(User.class));
	}

	@Test
	void registerRejectsDuplicateEmail() {
		when(userRepo.existsByEmailIgnoreCase("alice@example.com")).thenReturn(true);

		assertThrows(DuplicateUserException.class,
				() -> authService.register(new RegisterRequest("Alice@Example.com", "Alice", "Str0ng!Pass")));
		verify(userRepo, never()).save(any(User.class));
	}

	@Test
	void registerRejectsDuplicateUsername() {
		when(userRepo.existsByUsernameIgnoreCase("Alice")).thenReturn(true);

		assertThrows(DuplicateUserException.class,
				() -> authService.register(new RegisterRequest("alice@example.com", "Alice", "Str0ng!Pass")));
		verify(userRepo, never()).save(any(User.class));
	}

	@Test
	void registerRejectsPasswordsThatMissAnyPolicyRequirement() {
		assertThrows(IllegalArgumentException.class,
				() -> authService.register(new RegisterRequest("alice@example.com", "Alice", "lowercase!")));
		assertThrows(IllegalArgumentException.class,
				() -> authService.register(new RegisterRequest("alice@example.com", "Alice", "Uppercase")));
		assertThrows(IllegalArgumentException.class,
				() -> authService.register(new RegisterRequest("alice@example.com", "Alice", "Abc!123")));
		verify(userRepo, never()).save(any(User.class));
	}

	@Test
	void loginSendsCodeWithoutIssuingTokenAndVerificationConsumesChallenge() {
		User user = new User();
		user.setPassword(passwordEncoder.encode("Str0ng!Pass"));
		when(userRepo.findByEmailIgnoreCase("alice@example.com")).thenReturn(Optional.of(user));
		when(jwtTokenService.createToken(user)).thenReturn("signed-token");

		LoginResponse response = authService.login(new LoginRequest("Alice@Example.com", "Str0ng!Pass"));
		ArgumentCaptor<String> emailCaptor = ArgumentCaptor.forClass(String.class);
		ArgumentCaptor<String> codeCaptor = ArgumentCaptor.forClass(String.class);
		verify(loginCodeEmailService).sendLoginCode(emailCaptor.capture(), codeCaptor.capture());

		assertEquals("alice@example.com", emailCaptor.getValue());
		assertTrue(codeCaptor.getValue().matches("\\d{6}"));
		assertNotEquals(codeCaptor.getValue(), user.getLoginCodeHash());
		assertTrue(user.getLoginCodeExpiresAt().isAfter(Instant.now()));
		assertEquals(5, user.getLoginCodeAttemptsRemaining());
		assertTrue(response.challengeId().length() >= 40);
		verify(jwtTokenService, never()).createToken(any(User.class));
		when(userRepo.findByLoginChallengeId(response.challengeId())).thenReturn(Optional.of(user));

		LoginChallengeResponse verified = authService.verifyLogin(
				new LoginChallengeRequest(response.challengeId(), codeCaptor.getValue()));

		assertEquals("signed-token", verified.token());
		assertNull(user.getLoginChallengeId());
		assertNull(user.getLoginCodeHash());
		verify(jwtTokenService).createToken(user);
		verify(userRepo, times(2)).save(user);
	}

	@Test
	void loginCodeHasFiveAttemptsAndCannotBeReused() {
		User user = new User();
		user.setPassword(passwordEncoder.encode("Str0ng!Pass"));
		when(userRepo.findByEmailIgnoreCase("alice@example.com")).thenReturn(Optional.of(user));
		LoginResponse response = authService.login(new LoginRequest("alice@example.com", "Str0ng!Pass"));
		ArgumentCaptor<String> codeCaptor = ArgumentCaptor.forClass(String.class);
		verify(loginCodeEmailService).sendLoginCode(org.mockito.ArgumentMatchers.eq("alice@example.com"),
				codeCaptor.capture());
		String wrongCode = codeCaptor.getValue().equals("000000") ? "000001" : "000000";
		when(userRepo.findByLoginChallengeId(response.challengeId())).thenReturn(Optional.of(user));

		for (int attempt = 0; attempt < 5; attempt++) {
			assertThrows(InvalidLoginCodeException.class, () -> authService.verifyLogin(
					new LoginChallengeRequest(response.challengeId(), wrongCode)));
		}

		assertNull(user.getLoginChallengeId());
		assertEquals(0, user.getLoginCodeAttemptsRemaining());
		assertThrows(InvalidLoginCodeException.class,
				() -> authService.verifyLogin(new LoginChallengeRequest(response.challengeId(), wrongCode)));
		verify(jwtTokenService, never()).createToken(any(User.class));
	}

	@Test
	void loginRejectsExpiredCodes() {
		User user = new User();
		user.setLoginChallengeId("challenge");
		user.setLoginCodeHash("hash");
		user.setLoginCodeExpiresAt(Instant.now().minusSeconds(1));
		user.setLoginCodeAttemptsRemaining(5);
		when(userRepo.findByLoginChallengeId("challenge")).thenReturn(Optional.of(user));

		assertThrows(InvalidLoginCodeException.class,
				() -> authService.verifyLogin(new LoginChallengeRequest("challenge", "123456")));
		assertNull(user.getLoginChallengeId());
		verify(jwtTokenService, never()).createToken(any(User.class));
	}

	@Test
	void loginMailFailureInvalidatesTheChallenge() {
		User user = new User();
		user.setPassword(passwordEncoder.encode("Str0ng!Pass"));
		when(userRepo.findByEmailIgnoreCase("alice@example.com")).thenReturn(Optional.of(user));
		org.mockito.Mockito.doThrow(new MailSendException("SMTP unavailable"))
				.when(loginCodeEmailService).sendLoginCode(any(String.class), any(String.class));

		assertThrows(LoginCodeDeliveryException.class,
				() -> authService.login(new LoginRequest("alice@example.com", "Str0ng!Pass")));
		assertNull(user.getLoginChallengeId());
		verify(jwtTokenService, never()).createToken(any(User.class));
	}

	@Test
	void loginRejectsUnknownEmailAndWrongPasswordWithSameError() {
		when(userRepo.findByEmailIgnoreCase("unknown@example.com")).thenReturn(Optional.empty());
		InvalidCredentialsException unknownEmail = assertThrows(InvalidCredentialsException.class,
				() -> authService.login(new LoginRequest("unknown@example.com", "Str0ng!Pass")));

		User user = new User();
		user.setPassword(passwordEncoder.encode("Str0ng!Pass"));
		when(userRepo.findByEmailIgnoreCase("alice@example.com")).thenReturn(Optional.of(user));
		InvalidCredentialsException wrongPassword = assertThrows(InvalidCredentialsException.class,
				() -> authService.login(new LoginRequest("alice@example.com", "Wrong!Pass")));

		assertEquals(unknownEmail.getMessage(), wrongPassword.getMessage());
		verify(jwtTokenService, never()).createToken(any(User.class));
		verify(userRepo, never()).save(any(User.class));
	}
}
