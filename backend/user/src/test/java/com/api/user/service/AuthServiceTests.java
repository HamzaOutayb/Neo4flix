package com.api.user.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.api.user.dto.LoginRequest;
import com.api.user.dto.LoginResponse;
import com.api.user.dto.RegisterRequest;
import com.api.user.dto.RegisterResponse;
import com.api.user.model.User;
import com.api.user.repository.UserRepo;

class AuthServiceTests {

	private final UserRepo userRepo = org.mockito.Mockito.mock(UserRepo.class);
	private final PasswordEncoder passwordEncoder = PasswordEncoderFactories.createDelegatingPasswordEncoder();
	private final JwtTokenService jwtTokenService = org.mockito.Mockito.mock(JwtTokenService.class);
	private final AuthService authService = new AuthService(userRepo, passwordEncoder, jwtTokenService);

	@Test
	void registerNormalizesIdentityAndStoresEncodedPassword() {
		when(userRepo.save(any(User.class))).thenAnswer(invocation -> {
			User user = invocation.getArgument(0);
			user.setId(1L);
			return user;
		});
		when(jwtTokenService.createToken(any(User.class))).thenReturn("signed-token");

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
		assertEquals("signed-token", response.token());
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
	void loginNormalizesEmailAndReturnsTokenForMatchingPassword() {
		User user = new User();
		user.setPassword(passwordEncoder.encode("Str0ng!Pass"));
		when(userRepo.findByEmailIgnoreCase("alice@example.com")).thenReturn(Optional.of(user));
		when(jwtTokenService.createToken(user)).thenReturn("signed-token");

		LoginResponse response = authService.login(new LoginRequest("Alice@Example.com", "Str0ng!Pass"));

		assertEquals("signed-token", response.token());
		verify(jwtTokenService).createToken(user);
		verify(userRepo, never()).save(any(User.class));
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
