package com.api.user.service;

public class LoginCodeDeliveryException extends RuntimeException {

	public LoginCodeDeliveryException(Throwable cause) {
		super("Unable to send a verification code", cause);
	}
}
