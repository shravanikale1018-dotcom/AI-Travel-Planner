package com.smarttravelplanner.service;

import java.time.Instant;
import java.util.Optional;

import com.smarttravelplanner.entity.AppUser;
import com.smarttravelplanner.entity.EmailOtpChallenge;
import com.smarttravelplanner.exception.AuthException;
import com.smarttravelplanner.repository.AppUserRepository;
import com.smarttravelplanner.repository.EmailOtpChallengeRepository;
import com.smarttravelplanner.security.OtpCryptography;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OtpAuthenticationServiceTest {

    @Mock
    private EmailOtpChallengeRepository challengeRepository;

    @Mock
    private AppUserRepository userRepository;

    @Mock
    private AuthRateLimiter rateLimiter;

    @Mock
    private OtpEmailService emailService;

    @Mock
    private OtpCryptography cryptography;

    private OtpAuthenticationService service;

    @BeforeEach
    void setUp() {
        service = new OtpAuthenticationService(
                challengeRepository,
                userRepository,
                rateLimiter,
                emailService,
                cryptography,
                300,
                60,
                5,
                5,
                20);
    }

    @Test
    void requestOtpNormalizesEmailAndSendsSixDigitCode() {
        when(challengeRepository.findByEmailForUpdate("traveller@example.com"))
                .thenReturn(Optional.empty());
        when(cryptography.hash(anyString())).thenReturn("only-a-hash-is-persisted");

        long expiry = service.requestOtp(" Traveller@Example.com ", "127.0.0.1");

        ArgumentCaptor<String> codeCaptor = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendOtp(eq("traveller@example.com"), codeCaptor.capture(), eq(300L));
        assertTrue(codeCaptor.getValue().matches("[0-9]{6}"));
        assertEquals(300L, expiry);
        verify(challengeRepository).saveAndFlush(any(EmailOtpChallenge.class));
    }

    @Test
    void missingPepperFailsBeforeRateLimitsAreCharged() {
        org.mockito.Mockito.doThrow(new AuthException(
                org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,
                "OTP hashing is not configured."))
                .when(cryptography).requireConfigured();

        assertThrows(AuthException.class,
                () -> service.requestOtp("traveller@example.com", "127.0.0.1"));

        verify(rateLimiter, never()).check(anyString(), anyString(), org.mockito.ArgumentMatchers.anyInt());
        verify(challengeRepository, never()).saveAndFlush(any(EmailOtpChallenge.class));
    }

    @Test
    void failedEmailSendDeletesTheUnusableChallengeForImmediateRetry() {
        when(challengeRepository.findByEmailForUpdate("traveller@example.com"))
                .thenReturn(Optional.empty());
        when(cryptography.hash(anyString())).thenReturn("only-a-hash-is-persisted");
        doThrow(new AuthException(
                org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,
                "Email delivery failed."))
                .when(emailService).sendOtp(anyString(), anyString(), anyLong());

        assertThrows(AuthException.class,
                () -> service.requestOtp("traveller@example.com", "127.0.0.1"));

        ArgumentCaptor<EmailOtpChallenge> challengeCaptor = ArgumentCaptor.forClass(EmailOtpChallenge.class);
        verify(challengeRepository).saveAndFlush(challengeCaptor.capture());
        verify(challengeRepository).delete(challengeCaptor.getValue());
        verify(challengeRepository).flush();
    }

    @Test
    void validOtpIsConsumedAndReturnsTheNormalizedUser() {
        EmailOtpChallenge challenge = activeChallenge("stored-hash", 0, null);
        AppUser user = new AppUser("traveller@example.com");
        when(challengeRepository.findByEmailForUpdate("traveller@example.com"))
                .thenReturn(Optional.of(challenge));
        when(cryptography.matches("stored-hash", "otp:traveller@example.com:123456"))
                .thenReturn(true);
        when(userRepository.findByEmail("traveller@example.com")).thenReturn(Optional.of(user));

        AppUser verified = service.verifyOtp("Traveller@Example.com", "123456", "127.0.0.1");

        assertEquals(user, verified);
        assertNotNull(challenge.getConsumedAt());
        verify(challengeRepository).save(challenge);
    }

    @Test
    void incorrectOtpIncrementsAttemptCount() {
        EmailOtpChallenge challenge = activeChallenge("stored-hash", 0, null);
        when(challengeRepository.findByEmailForUpdate("traveller@example.com"))
                .thenReturn(Optional.of(challenge));
        when(cryptography.matches(eq("stored-hash"), anyString())).thenReturn(false);

        assertThrows(AuthException.class,
                () -> service.verifyOtp("traveller@example.com", "123456", "127.0.0.1"));

        assertEquals(1, challenge.getFailedAttempts());
        verify(challengeRepository).save(challenge);
    }

    @Test
    void expiredOtpIsConsumedAndRejected() {
        EmailOtpChallenge challenge = new EmailOtpChallenge(
                "traveller@example.com", "stored-hash", Instant.now().minusSeconds(1), Instant.now().minusSeconds(301));
        when(challengeRepository.findByEmailForUpdate("traveller@example.com"))
                .thenReturn(Optional.of(challenge));

        assertThrows(AuthException.class,
                () -> service.verifyOtp("traveller@example.com", "123456", "127.0.0.1"));

        assertNotNull(challenge.getConsumedAt());
        verify(cryptography, never()).matches(anyString(), anyString());
    }

    @Test
    void consumedOtpCannotBeReused() {
        EmailOtpChallenge challenge = activeChallenge("stored-hash", 0, Instant.now().minusSeconds(1));
        when(challengeRepository.findByEmailForUpdate("traveller@example.com"))
                .thenReturn(Optional.of(challenge));

        assertThrows(AuthException.class,
                () -> service.verifyOtp("traveller@example.com", "123456", "127.0.0.1"));

        verify(cryptography, never()).matches(anyString(), anyString());
    }

    @Test
    void resendCooldownPreventsAnotherEmail() {
        EmailOtpChallenge challenge = activeChallenge("stored-hash", 0, null);
        challenge.setLastSentAt(Instant.now());
        when(challengeRepository.findByEmailForUpdate("traveller@example.com"))
                .thenReturn(Optional.of(challenge));

        assertThrows(AuthException.class,
                () -> service.requestOtp("traveller@example.com", "127.0.0.1"));

        verify(emailService, never()).sendOtp(anyString(), anyString(), anyLong());
    }

    @Test
    void wrongOtpAtAttemptLimitConsumesChallenge() {
        EmailOtpChallenge challenge = activeChallenge("stored-hash", 4, null);
        when(challengeRepository.findByEmailForUpdate("traveller@example.com"))
                .thenReturn(Optional.of(challenge));
        when(cryptography.matches(eq("stored-hash"), anyString())).thenReturn(false);

        assertThrows(AuthException.class,
                () -> service.verifyOtp("traveller@example.com", "123456", "127.0.0.1"));

        assertEquals(5, challenge.getFailedAttempts());
        assertNotNull(challenge.getConsumedAt());
    }

    private EmailOtpChallenge activeChallenge(String hash, int attempts, Instant consumedAt) {
        EmailOtpChallenge challenge = new EmailOtpChallenge(
                "traveller@example.com", hash, Instant.now().plusSeconds(300), Instant.now().minusSeconds(120));
        challenge.setFailedAttempts(attempts);
        challenge.setConsumedAt(consumedAt);
        return challenge;
    }
}