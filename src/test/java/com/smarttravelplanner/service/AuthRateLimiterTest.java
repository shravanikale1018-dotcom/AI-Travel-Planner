package com.smarttravelplanner.service;

import java.time.Instant;
import java.util.Optional;

import com.smarttravelplanner.entity.AuthRateLimit;
import com.smarttravelplanner.exception.AuthException;
import com.smarttravelplanner.repository.AuthRateLimitRepository;
import com.smarttravelplanner.security.OtpCryptography;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthRateLimiterTest {

    @Mock
    private AuthRateLimitRepository repository;

    @Mock
    private OtpCryptography cryptography;

    private AuthRateLimiter rateLimiter;

    @BeforeEach
    void setUp() {
        rateLimiter = new AuthRateLimiter(repository, cryptography, 600);
        when(cryptography.hash("request-email:traveller@example.com")).thenReturn("hashed-email-key");
    }

    @Test
    void firstRequestCreatesAnOpaqueBucket() {
        when(repository.findByKeyForUpdate("hashed-email-key")).thenReturn(Optional.empty());

        rateLimiter.check("request-email", "traveller@example.com", 5);

        verify(repository).saveAndFlush(any(AuthRateLimit.class));
    }

    @Test
    void requestAtLimitIsRejected() {
        AuthRateLimit bucket = new AuthRateLimit("hashed-email-key", Instant.now(), 5);
        when(repository.findByKeyForUpdate("hashed-email-key")).thenReturn(Optional.of(bucket));

        AuthException exception = assertThrows(AuthException.class,
                () -> rateLimiter.check("request-email", "traveller@example.com", 5));

        assertEquals(429, exception.getStatus().value());
        verify(repository, never()).save(any(AuthRateLimit.class));
    }

    @Test
    void expiredWindowResetsItsCounter() {
        AuthRateLimit bucket = new AuthRateLimit(
                "hashed-email-key", Instant.now().minusSeconds(601), 5);
        when(repository.findByKeyForUpdate("hashed-email-key")).thenReturn(Optional.of(bucket));

        rateLimiter.check("request-email", "traveller@example.com", 5);

        assertEquals(1, bucket.getRequestCount());
        verify(repository).save(bucket);
    }
}