package com.smarttravelplanner.controller;

import java.util.Map;

import com.smarttravelplanner.dto.CurrentUserDTO;
import com.smarttravelplanner.dto.OtpRequestDTO;
import com.smarttravelplanner.dto.OtpRequestResponseDTO;
import com.smarttravelplanner.dto.OtpVerificationDTO;
import com.smarttravelplanner.dto.LoginRequestDTO;
import com.smarttravelplanner.dto.ProfileUpdateDTO;
import com.smarttravelplanner.dto.RegisterRequestDTO;
import com.smarttravelplanner.entity.AppUser;
import com.smarttravelplanner.security.TravelUserPrincipal;
import com.smarttravelplanner.service.OtpAuthenticationService;
import com.smarttravelplanner.service.PasswordAuthenticationService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final OtpAuthenticationService otpAuthenticationService;
    private final SecurityContextRepository securityContextRepository;
    private final SessionAuthenticationStrategy sessionAuthenticationStrategy;
    private final CsrfTokenRepository csrfTokenRepository;
    private final PasswordAuthenticationService passwordAuthenticationService;

    public AuthController(
            OtpAuthenticationService otpAuthenticationService,
            SecurityContextRepository securityContextRepository,
            SessionAuthenticationStrategy sessionAuthenticationStrategy,
            CsrfTokenRepository csrfTokenRepository,
            PasswordAuthenticationService passwordAuthenticationService) {
        this.otpAuthenticationService = otpAuthenticationService;
        this.securityContextRepository = securityContextRepository;
        this.sessionAuthenticationStrategy = sessionAuthenticationStrategy;
        this.csrfTokenRepository = csrfTokenRepository;
        this.passwordAuthenticationService = passwordAuthenticationService;
    }

    @GetMapping("/csrf")
    public Map<String, String> csrfToken(CsrfToken csrfToken) {
        return Map.of("token", csrfToken.getToken(), "headerName", csrfToken.getHeaderName());
    }

    @PostMapping("/request-otp")
    public ResponseEntity<OtpRequestResponseDTO> requestOtp(
            @Valid @RequestBody OtpRequestDTO request,
            HttpServletRequest servletRequest) {
        long expirySeconds = otpAuthenticationService.requestOtp(
                request.getEmail(), servletRequest.getRemoteAddr());
        OtpRequestResponseDTO response = new OtpRequestResponseDTO(
                "If this address can receive mail, a verification code has been sent.",
                expirySeconds,
                otpAuthenticationService.getResendCooldownSeconds());
        return ResponseEntity.accepted().body(response);
    }

    @PostMapping("/verify-otp")
    public CurrentUserDTO verifyOtp(
            @Valid @RequestBody OtpVerificationDTO request,
            HttpServletRequest servletRequest,
            HttpServletResponse servletResponse) {
        AppUser user = otpAuthenticationService.verifyOtp(
                request.getEmail(), request.getOtp(), servletRequest.getRemoteAddr());
        establishSession(user, servletRequest, servletResponse);
        return toCurrentUser(user);
    }

    @PostMapping("/register")
    public ResponseEntity<CurrentUserDTO> register(
            @Valid @RequestBody RegisterRequestDTO request,
            HttpServletRequest servletRequest,
            HttpServletResponse servletResponse) {
        AppUser user = passwordAuthenticationService.register(
                request.getEmail(),
                request.getPassword(),
                request.getDisplayName(),
                request.getPhone());
        establishSession(user, servletRequest, servletResponse);
        return ResponseEntity.status(HttpStatus.CREATED).body(toCurrentUser(user));
    }

    @PostMapping("/login")
    public CurrentUserDTO login(
            @Valid @RequestBody LoginRequestDTO request,
            HttpServletRequest servletRequest,
            HttpServletResponse servletResponse) {
        AppUser user = passwordAuthenticationService.login(request.getEmail(), request.getPassword());
        establishSession(user, servletRequest, servletResponse);
        return toCurrentUser(user);
    }

    @PutMapping("/profile")
    public CurrentUserDTO updateProfile(
            @Valid @RequestBody ProfileUpdateDTO request,
            @org.springframework.security.core.annotation.AuthenticationPrincipal TravelUserPrincipal principal) {
        AppUser user = passwordAuthenticationService.updateProfile(
                principal.getUserId(),
                request.getDisplayName(),
                request.getPhone());
        return toCurrentUser(user);
    }

    private void establishSession(
            AppUser user,
            HttpServletRequest servletRequest,
            HttpServletResponse servletResponse) {
        TravelUserPrincipal principal = TravelUserPrincipal.from(user);
        Authentication authentication = new UsernamePasswordAuthenticationToken(
                principal, null, principal.getAuthorities());

        sessionAuthenticationStrategy.onAuthentication(authentication, servletRequest, servletResponse);
        CsrfToken rotatedCsrfToken = csrfTokenRepository.generateToken(servletRequest);
        csrfTokenRepository.saveToken(rotatedCsrfToken, servletRequest, servletResponse);
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, servletRequest, servletResponse);
    }

    @GetMapping("/me")
    public CurrentUserDTO currentUser(Authentication authentication) {
        TravelUserPrincipal principal = (TravelUserPrincipal) authentication.getPrincipal();
        return new CurrentUserDTO(
                principal.getUserId(),
                principal.getUsername(),
                principal.getDisplayName(),
                principal.getPhone(),
                principal.getRole());
    }

    private CurrentUserDTO toCurrentUser(AppUser user) {
        return new CurrentUserDTO(
                user.getId(),
                user.getEmail(),
                user.getDisplayName(),
                user.getPhone(),
                user.getRole().name());
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            HttpServletRequest request,
            HttpServletResponse response,
            Authentication authentication) {
        if (authentication != null) {
                var session = request.getSession(false);
                if (session != null) {
                    session.invalidate();
                }
        }
        SecurityContextHolder.clearContext();
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }
}