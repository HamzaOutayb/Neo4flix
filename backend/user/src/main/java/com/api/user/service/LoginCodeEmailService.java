package com.api.user.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class LoginCodeEmailService {

	private final JavaMailSender mailSender;
	private final String fromAddress;

	public LoginCodeEmailService(
			JavaMailSender mailSender,
			@Value("${SMTP_FROM:${SMTP_USERNAME}}") String fromAddress) {
		this.mailSender = mailSender;
		this.fromAddress = fromAddress;
	}

	public void sendLoginCode(String email, String code) {
		SimpleMailMessage message = new SimpleMailMessage();
		message.setFrom(fromAddress);
		message.setTo(email);
		message.setSubject("Your Neo4flix sign-in code");
		message.setText("Your sign-in verification code is " + code
				+ ". It expires in 5 minutes. If you did not request this code, you can ignore this email.");
		mailSender.send(message);
	}
}
