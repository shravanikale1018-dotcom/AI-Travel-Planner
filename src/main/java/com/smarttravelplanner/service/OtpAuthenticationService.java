package com.smarttravelplanner.service;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Locale;

import com.smarttravelplanner.entity.AppUser;
import com.smarttravelplanner.entity.EmailOtpChallenge;
import com.smarttravelplanner.exception.AuthException;
import com.smarttravelplanner.repository.AppUserRepository;
import com.smarttravelplanner.repository.EmailOtpChallengeRepository;
import com.smarttravelplanner.security.OtpCryptography;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OtpAuthenticationService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final String INVALID_CODE_MESSAGE = "The verification code is invalid or expired. Request a new code and try again.";

    private final EmailOtpChallengeRepository challengeRepository;
    private final AppUserRepository userRepository;
    private final AuthRateLimiter rateLimiter;
    private final OtpEmailService emailService;
    private final OtpCryptography cryptography;
    private final long expirySeconds;
    private final long cooldownSeconds;
    private final int maximumAttempts;
    private final int emailRequestLimit;
    private final int ipRequestLimit;

    public OtpAuthenticationService(
            EmailOtpChallengeRepository challengeRepository,
            AppUserRepository userRepository,
            AuthRateLimiter rateLimiter,
            OtpEmailService emailService,
            OtpCryptography cryptography,
            @Value("${app.auth.otp-expiry-seconds:300}") long expirySeconds,
            @Value("${app.auth.otp-resend-cooldown-seconds:60}") long cooldownSeconds,
            @Value("${app.auth.otp-max-attempts:5}") int maximumAttempts,
            @Value("${app.auth.email-requests-per-window:5}") int emailRequestLimit,
            @Value("${app.auth.ip-requests-per-window:20}") int ipRequestLimit) {
        this.challengeRepository = challengeRepository;
        this.userRepository = userRepository;
        this.rateLimiter = rateLimiter;
        this.emailService = emailService;
        this.cryptography = cryptography;
        this.expirySeconds = expirySeconds;
        this.cooldownSeconds = cooldownSeconds;
        this.maximumAttempts = maximumAttempts;
        this.emailRequestLimit = emailRequestLimit;
        this.ipRequestLimit = ipRequestLimit;
    }

    @Transactional(noRollbackFor = AuthException.class)
    public long requestOtp(String submittedEmail, String clientIp) {
        String email = normalizeEmail(submittedEmail);
        emailService.requireConfigured();
        cryptography.requireConfigured();

        rateLimiter.check("otp-request-email", email, emailRequestLimit);
        rateLimiter.check("otp-request-ip", clientIp, ipRequestLimit);

        Instant now = Instant.now();
        EmailOtpChallenge challenge = challengeRepository.findByEmailForUpdate(email).orElse(null);
        if (challenge != null && challenge.getLastSentAt().plusSeconds(cooldownSeconds).isAfter(now)) {
            throw new AuthException(HttpStatus.TOO_MANY_REQUESTS,
                    "Please wait before requesting another verification code.");
        }

        String code = String.format(Locale.ROOT, "%06d", SECURE_RANDOM.nextInt(1_000_000));
        String codeHash = cryptography.hash("otp:" + email + ":" + code);
        Instant expiresAt = now.plusSeconds(expirySeconds);

        if (challenge == null) {
            challenge = new EmailOtpChallenge(email, codeHash, expiresAt, now);
        } else {
            challenge.replace(codeHash, expiresAt, now);
        }
        challengeRepository.saveAndFlush(challenge);
        try {
            emailService.sendOtp(email, code, expirySeconds);
        } catch (AuthException exception) {
            challengeRepository.delete(challenge);
            challengeRepository.flush();
            throw exception;
        }
        return expirySeconds;
    }

    @Transactional(noRollbackFor = AuthException.class)
    public AppUser verifyOtp(String submittedEmail, String code, String clientIp) {
        String email = normalizeEmail(submittedEmail);
        rateLimiter.check("otp-verify-email", email, emailRequestLimit * 2);
        rateLimiter.check("otp-verify-ip", clientIp, ipRequestLimit * 2);

        Instant now = Instant.now();
        EmailOtpChallenge challenge = challengeRepository.findByEmailForUpdate(email).orElse(null);
        if (challenge == null || challenge.getConsumedAt() != null
                || !challenge.getExpiresAt().isAfter(now)
                || challenge.getFailedAttempts() >= maximumAttempts) {
            if (challenge != null && challenge.getConsumedAt() == null) {
                challenge.setConsumedAt(now);
                challengeRepository.save(challenge);
            }
            throw new AuthException(HttpStatus.BAD_REQUEST, INVALID_CODE_MESSAGE);
        }

        if (!cryptography.matches(challenge.getCodeHash(), "otp:" + email + ":" + code)) {
            int attempts = challenge.getFailedAttempts() + 1;
            challenge.setFailedAttempts(attempts);
            if (attempts >= maximumAttempts) {
                challenge.setConsumedAt(now);
            }
            challengeRepository.save(challenge);
            if (attempts >= maximumAttempts) {
                throw new AuthException(HttpStatus.TOO_MANY_REQUESTS,
                        "Too many incorrect codes. Request a new verification code.");
            }
            throw new AuthException(HttpStatus.BAD_REQUEST, INVALID_CODE_MESSAGE);
        }

        challenge.setConsumedAt(now);
        challengeRepository.save(challenge);
        return userRepository.findByEmail(email).orElseGet(() -> userRepository.save(new AppUser(email)));
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    public long getResendCooldownSeconds() {
        return cooldownSeconds;
    }
}