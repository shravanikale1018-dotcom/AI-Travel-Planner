package com.smarttravelplanner.service;

import com.smarttravelplanner.exception.AuthException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class OtpEmailServiceTest {

    @Test
    void missingSmtpConfigurationFailsInsteadOfPretendingToSend() {
        @SuppressWarnings("unchecked")
        ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);
        when(provider.getIfAvailable()).thenReturn(null);
        OtpEmailService service = new OtpEmailService(provider, "", "", "", "", true);

        AuthException exception = assertThrows(AuthException.class, service::requireConfigured);

        assertEquals(503, exception.getStatus().value());
    }

    @Test
    void configuredSmtpSenderReceivesVerificationMessage() {
        @SuppressWarnings("unchecked")
        ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);
        JavaMailSender sender = mock(JavaMailSender.class);
        when(provider.getIfAvailable()).thenReturn(sender);
        when(provider.getObject()).thenReturn(sender);
        OtpEmailService service = new OtpEmailService(
                provider, "smtp.example.test", "mailer", "test-only-password", "planner@example.test", true);

        service.sendOtp("traveller@example.test", "123456", 300);

        org.mockito.ArgumentCaptor<SimpleMailMessage> message =
                org.mockito.ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(sender).send(message.capture());
        assertEquals("traveller@example.test", message.getValue().getTo()[0]);
        org.junit.jupiter.api.Assertions.assertTrue(message.getValue().getText().contains("123456"));
    }
}