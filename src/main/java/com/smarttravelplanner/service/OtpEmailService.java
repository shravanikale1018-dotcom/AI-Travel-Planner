package com.smarttravelplanner.service;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import com.smarttravelplanner.exception.AuthException;

@Service
public class OtpEmailService {

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final String host;
    private final String username;
    private final String password;
    private final String from;
    private final boolean smtpAuth;

    public OtpEmailService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            @Value("${spring.mail.host:}") String host,
            @Value("${spring.mail.username:}") String username,
            @Value("${spring.mail.password:}") String password,
            @Value("${app.auth.mail-from:}") String from,
            @Value("${spring.mail.properties.mail.smtp.auth:true}") boolean smtpAuth) {
        this.mailSenderProvider = mailSenderProvider;
        this.host = host;
        this.username = username;
        this.password = password;
        this.from = from;
        this.smtpAuth = smtpAuth;
    }

    public void requireConfigured() {
        if (host.isBlank() || from.isBlank() || (smtpAuth && (username.isBlank() || password.isBlank()))
                || mailSenderProvider.getIfAvailable() == null) {
            throw new AuthException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Email delivery is not configured. Configure MAIL_HOST, MAIL_FROM, and the SMTP credentials in the backend environment.");
        }
    }

    public void sendOtp(String email, String code, long expirySeconds) {
        requireConfigured();
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(email);
        message.setSubject("Your Smart Travel Planner verification code");
        message.setText("Your verification code is " + code + ". It expires in "
                + (expirySeconds / 60) + " minutes. If you did not request this code, you can ignore this email.");

        try {
            mailSenderProvider.getObject().send(message);
        } catch (MailException exception) {
            throw new AuthException(HttpStatus.SERVICE_UNAVAILABLE,
                    "The verification email could not be sent. Check the backend email service configuration and try again.");
        }
    }
}