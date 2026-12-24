package com.smarttravelplanner.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

@Entity
@Table(name = "auth_rate_limit")
public class AuthRateLimit {

    @Id
    @Column(length = 64)
    private String bucketKey;

    @Column(nullable = false)
    private Instant windowStartedAt;

    @Column(nullable = false)
    private int requestCount;

    @Version
    private Long version;

    public AuthRateLimit() {
    }

    public AuthRateLimit(String bucketKey, Instant windowStartedAt, int requestCount) {
        this.bucketKey = bucketKey;
        this.windowStartedAt = windowStartedAt;
        this.requestCount = requestCount;
    }

    public Instant getWindowStartedAt() {
        return windowStartedAt;
    }

    public int getRequestCount() {
        return requestCount;
    }

    public void startNewWindow(Instant now) {
        windowStartedAt = now;
        requestCount = 1;
    }

    public void increment() {
        requestCount++;
    }
}