package com.smarttravelplanner.dto;

import java.time.Instant;

public class TripPlanResponseDTO {

    private Long id;
    private Long tripId;
    private String networkId;
    private String frontAgent;
    private String summary;
    private String destinationsJson;
    private String itineraryJson;
    private String hotelsJson;
    private String budgetJson;
    private String savingsJson;
    private String tipsJson;
    private String rawOutput;
    private boolean liveHotelVerified;
    private Instant createdAt;
    private Instant updatedAt;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getTripId() {
        return tripId;
    }

    public void setTripId(Long tripId) {
        this.tripId = tripId;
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

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
