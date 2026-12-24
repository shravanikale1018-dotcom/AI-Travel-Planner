package com.smarttravelplanner.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

/**
 * Stores a generated TripGenie AI multi-agent travel plan snapshot owned by
 * an authenticated user and optionally linked to one of their saved Trips.
 */
@Entity
@Table(name = "trip_plan")
public class TripPlan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "trip_id")
    private Trip trip;

    @Column(nullable = false, length = 64)
    private String networkId;

    @Column(nullable = false, length = 64)
    private String frontAgent;

    @Column(length = 2000)
    private String summary;

    @Column(columnDefinition = "LONGTEXT")
    private String destinationsJson;

    @Column(columnDefinition = "LONGTEXT")
    private String itineraryJson;

    @Column(columnDefinition = "LONGTEXT")
    private String hotelsJson;

    @Column(columnDefinition = "LONGTEXT")
    private String budgetJson;

    @Column(columnDefinition = "LONGTEXT")
    private String savingsJson;

    @Column(columnDefinition = "LONGTEXT")
    private String tipsJson;

    @Column(columnDefinition = "LONGTEXT")
    private String rawOutput;

    @Column(nullable = false)
    private boolean liveHotelVerified = false;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    public TripPlan() {
    }

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        if (createdAt == null) {
            createdAt = now;
        }
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public AppUser getUser() {
        return user;
    }

    public void setUser(AppUser user) {
        this.user = user;
    }

    public Trip getTrip() {
        return trip;
    }

    public void setTrip(Trip trip) {
        this.trip = trip;
    }

    public String getNetworkId() {
        return networkId;
    }

    public void setNetworkId(String networkId) {
        this.networkId = networkId;
    }

    public String getFrontAgent() {
        return frontAgent;
    }

    public void setFrontAgent(String frontAgent) {
        this.frontAgent = frontAgent;
    }

    public String getSummary() {
        return summary;
    }

    public void setSummary(String summary) {
        this.summary = summary;
    }

    public String getDestinationsJson() {
        return destinationsJson;
    }

    public void setDestinationsJson(String destinationsJson) {
        this.destinationsJson = destinationsJson;
    }

    public String getItineraryJson() {
        return itineraryJson;
    }

    public void setItineraryJson(String itineraryJson) {
        this.itineraryJson = itineraryJson;
    }

    public String getHotelsJson() {
        return hotelsJson;
    }

    public void setHotelsJson(String hotelsJson) {
        this.hotelsJson = hotelsJson;
    }

    public String getBudgetJson() {
        return budgetJson;
    }

    public void setBudgetJson(String budgetJson) {
        this.budgetJson = budgetJson;
    }

    public String getSavingsJson() {
        return savingsJson;
    }

    public void setSavingsJson(String savingsJson) {
        this.savingsJson = savingsJson;
    }

    public String getTipsJson() {
        return tipsJson;
    }

    public void setTipsJson(String tipsJson) {
        this.tipsJson = tipsJson;
    }

    public String getRawOutput() {
        return rawOutput;
    }

    public void setRawOutput(String rawOutput) {
        this.rawOutput = rawOutput;
    }

    public boolean isLiveHotelVerified() {
        return liveHotelVerified;
    }

    public void setLiveHotelVerified(boolean liveHotelVerified) {
        this.liveHotelVerified = liveHotelVerified;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
