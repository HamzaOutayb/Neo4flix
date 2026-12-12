package com.api.user.service;

public class InvalidLoginCodeException extends RuntimeException {

	public InvalidLoginCodeException() {
		super("Invalid or expired verification code");
	}
}
