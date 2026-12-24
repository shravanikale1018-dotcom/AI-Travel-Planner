package com.smarttravelplanner.controller;

import com.smarttravelplanner.config.SecurityConfig;
import com.smarttravelplanner.entity.AppUser;
import com.smarttravelplanner.service.OtpAuthenticationService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.security.autoconfigure.web.servlet.SecurityFilterAutoConfiguration;
import org.springframework.boot.security.autoconfigure.web.servlet.ServletWebSecurityAutoConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AuthController.class)
@Import({SecurityConfig.class, ServletWebSecurityAutoConfiguration.class, SecurityFilterAutoConfiguration.class})
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private OtpAuthenticationService otpAuthenticationService;

    @Test
    void requestOtpRejectsInvalidEmail() throws Exception {
        mockMvc.perform(post("/api/auth/request-otp")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"not-an-email\"}"))
                .andExpect(status().isBadRequest());
    }

        @Test
        void requestOtpRequiresCsrfToken() throws Exception {
                mockMvc.perform(post("/api/auth/request-otp")
                                                .contentType(MediaType.APPLICATION_JSON)
                                                .content("{\"email\":\"traveller@example.com\"}"))
                                .andExpect(status().isForbidden());
        }

    @Test
    void requestOtpReturnsGenericDeliveryMessage() throws Exception {
        when(otpAuthenticationService.requestOtp("traveller@example.com", "127.0.0.1"))
                .thenReturn(300L);
        when(otpAuthenticationService.getResendCooldownSeconds()).thenReturn(60L);

        mockMvc.perform(post("/api/auth/request-otp")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"traveller@example.com\"}"))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.message").value(
                        "If this address can receive mail, a verification code has been sent."))
                .andExpect(jsonPath("$.expiresInSeconds").value(300))
                .andExpect(jsonPath("$.resendAfterSeconds").value(60));
    }

    @Test
    void verifiedUserSessionPersistsUntilLogout() throws Exception {
        when(otpAuthenticationService.verifyOtp(
                eq("traveller@example.com"), eq("123456"), anyString()))
                .thenReturn(new AppUser("traveller@example.com"));

        MvcResult loginResult = mockMvc.perform(post("/api/auth/verify-otp")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"traveller@example.com\",\"otp\":\"123456\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("traveller@example.com"))
                .andReturn();

        MockHttpSession session = (MockHttpSession) loginResult.getRequest().getSession(false);
        mockMvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("traveller@example.com"));

        mockMvc.perform(post("/api/auth/logout").session(session).with(csrf()))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());

        verify(otpAuthenticationService).verifyOtp(
                eq("traveller@example.com"), eq("123456"), anyString());
    }
}