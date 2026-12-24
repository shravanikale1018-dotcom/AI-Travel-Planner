package com.smarttravelplanner.dto;

public class OtpRequestResponseDTO {

    private final String message;
    private final long expiresInSeconds;
    private final long resendAfterSeconds;

    public OtpRequestResponseDTO(String message, long expiresInSeconds, long resendAfterSeconds) {
        this.message = message;
        this.expiresInSeconds = expiresInSeconds;
        this.resendAfterSeconds = resendAfterSeconds;
    }

    public String getMessage() {
        return message;
    }

    public long getExpiresInSeconds() {
        return expiresInSeconds;
    }

    public long getResendAfterSeconds() {
        return resendAfterSeconds;
    }
}