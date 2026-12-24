package com.smarttravelplanner.service;

import java.time.Duration;
import java.time.Instant;

import com.smarttravelplanner.entity.AuthRateLimit;
import com.smarttravelplanner.exception.AuthException;
import com.smarttravelplanner.repository.AuthRateLimitRepository;
import com.smarttravelplanner.security.OtpCryptography;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class AuthRateLimiter {

    private final AuthRateLimitRepository rateLimitRepository;
    private final OtpCryptography cryptography;
    private final Duration window;

    public AuthRateLimiter(
            AuthRateLimitRepository rateLimitRepository,
            OtpCryptography cryptography,
            @Value("${app.auth.rate-limit-window-seconds:600}") long windowSeconds) {
        this.rateLimitRepository = rateLimitRepository;
        this.cryptography = cryptography;
        this.window = Duration.ofSeconds(windowSeconds);
    }

    public void check(String category, String identifier, int maximumRequests) {
        Instant now = Instant.now();
        String key = cryptography.hash(category + ":" + identifier);
        AuthRateLimit bucket = rateLimitRepository.findByKeyForUpdate(key).orElse(null);

        if (bucket == null) {
            rateLimitRepository.saveAndFlush(new AuthRateLimit(key, now, 1));
            return;
        }

        if (!bucket.getWindowStartedAt().plus(window).isAfter(now)) {
            bucket.startNewWindow(now);
        } else if (bucket.getRequestCount() >= maximumRequests) {
            throw new AuthException(HttpStatus.TOO_MANY_REQUESTS,
                    "Too many authentication requests. Please wait and try again.");
        } else {
            bucket.increment();
        }

        rateLimitRepository.save(bucket);
    }
}