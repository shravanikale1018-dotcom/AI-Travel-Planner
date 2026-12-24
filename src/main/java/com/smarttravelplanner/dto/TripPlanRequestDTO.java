package com.smarttravelplanner.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class TripPlanRequestDTO {

    private Long tripId;

    @NotBlank(message = "Network ID is required.")
    @Size(max = 64, message = "Network ID must be 64 characters or fewer.")
    private String networkId;

    @NotBlank(message = "Front agent name is required.")
    @Size(max = 64, message = "Front agent name must be 64 characters or fewer.")
    private String frontAgent;

    @Size(max = 2000, message = "Summary must be 2000 characters or fewer.")
    private String summary;

    @Size(max = 200_000, message = "Destinations payload exceeds maximum size.")
    private String destinationsJson;

    @Size(max = 200_000, message = "Itinerary payload exceeds maximum size.")
    private String itineraryJson;

    @Size(max = 200_000, message = "Hotels payload exceeds maximum size.")
    private String hotelsJson;

    @Size(max = 100_000, message = "Budget payload exceeds maximum size.")
    private String budgetJson;

    @Size(max = 100_000, message = "Savings payload exceeds maximum size.")
    private String savingsJson;

    @Size(max = 100_000, message = "Tips payload exceeds maximum size.")
    private String tipsJson;

    @Size(max = 300_000, message = "Raw output exceeds maximum size.")
    private String rawOutput;

    private boolean liveHotelVerified = false;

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
}
