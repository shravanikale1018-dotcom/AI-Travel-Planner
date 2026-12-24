package com.smarttravelplanner.security;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.HexFormat;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import com.smarttravelplanner.exception.AuthException;

@Component
public class OtpCryptography {

    private final String pepper;

    public OtpCryptography(@Value("${app.auth.otp-pepper:}") String pepper) {
        this.pepper = pepper;
    }

    public String hash(String value) {
        requireConfigured();

        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(pepper.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(value.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException exception) {
            throw new IllegalStateException("Secure OTP hashing is unavailable.", exception);
        }
    }

    public void requireConfigured() {
        if (pepper == null || pepper.length() < 32) {
            throw new AuthException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Authentication is not configured. Set APP_AUTH_OTP_PEPPER to a random secret of at least 32 characters.");
        }
    }

    public boolean matches(String expectedHash, String candidate) {
        byte[] expected = expectedHash.getBytes(StandardCharsets.US_ASCII);
        byte[] actual = hash(candidate).getBytes(StandardCharsets.US_ASCII);
        return MessageDigest.isEqual(expected, actual);
    }
}