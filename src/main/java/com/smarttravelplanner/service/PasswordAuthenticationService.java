package com.smarttravelplanner.service;

import java.util.Locale;

import com.smarttravelplanner.entity.AppUser;
import com.smarttravelplanner.exception.AuthException;
import com.smarttravelplanner.exception.ResourceNotFoundException;
import com.smarttravelplanner.repository.AppUserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PasswordAuthenticationService {

    private final AppUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public PasswordAuthenticationService(
            AppUserRepository userRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public AppUser register(String submittedEmail, String password, String displayName, String phone) {
        String email = normalizeEmail(submittedEmail);
        if (password == null || password.length() < 8 || password.length() > 100) {
            throw new AuthException(HttpStatus.BAD_REQUEST,
                    "Password must be between 8 and 100 characters.");
        }
        if (userRepository.findByEmail(email).isPresent()) {
            throw new AuthException(HttpStatus.CONFLICT, "An account already exists for this email.");
        }

        AppUser user = new AppUser(email);
        user.setDisplayName(blankToNull(displayName));
        user.setPhone(blankToNull(phone));
        user.setPasswordHash(passwordEncoder.encode(password));
        return userRepository.save(user);
    }

    @Transactional(readOnly = true)
    public AppUser login(String submittedEmail, String password) {
        String email = normalizeEmail(submittedEmail);
        AppUser user = userRepository.findByEmail(email).orElseThrow(() ->
                new AuthException(HttpStatus.UNAUTHORIZED, "Email or password is incorrect."));
        if (user.getPasswordHash() == null
                || !passwordEncoder.matches(password == null ? "" : password, user.getPasswordHash())) {
            throw new AuthException(HttpStatus.UNAUTHORIZED, "Email or password is incorrect.");
        }
        return user;
    }

    @Transactional
    public AppUser updateProfile(Long userId, String displayName, String phone) {
        AppUser user = userRepository.findById(userId).orElseThrow(() ->
                new ResourceNotFoundException("User not found."));
        user.setDisplayName(blankToNull(displayName));
        user.setPhone(blankToNull(phone));
        return userRepository.save(user);
    }

    private String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
