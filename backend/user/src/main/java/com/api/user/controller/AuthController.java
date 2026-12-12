package com.api.user.controller;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.api.user.dto.LoginRequest;
import com.api.user.dto.LoginChallengeRequest;
import com.api.user.dto.LoginChallengeResponse;
import com.api.user.dto.LoginResponse;
import com.api.user.dto.RegisterRequest;
import com.api.user.dto.RegisterResponse;
import com.api.user.service.AuthService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

	private final AuthService authService;

	public AuthController(AuthService authService) {
		this.authService = authService;
	}
    
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
	public RegisterResponse register(@Valid @RequestBody RegisterRequest request) {
		return authService.register(request);
	}

	@PostMapping("/login")
	public LoginResponse login(@Valid @RequestBody LoginRequest request) {
		return authService.login(request);
	}

	@PostMapping("/login/verify")
	public LoginChallengeResponse verifyLogin(@Valid @RequestBody LoginChallengeRequest request) {
		return authService.verifyLogin(request);
	}
}