package com.smarttravelplanner.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class TripRequestDTO {

    @Size(max = 120, message = "Starting location must be 120 characters or fewer.")
    private String origin;

    @NotBlank(message = "Destination is required.")
    @Size(max = 160, message = "Destination must be 160 characters or fewer.")
    private String destination;

    @NotNull(message = "Departure date is required.")
    private LocalDate startDate;

    @NotNull(message = "Return date is required.")
    private LocalDate endDate;

    @NotNull(message = "Budget is required.")
    @DecimalMin(value = "0.0", inclusive = true, message = "Budget must be zero or more.")
    private Double budget;

    @Size(max = 8, message = "Currency code must be 8 characters or fewer.")
    private String currency;

    @NotNull(message = "Number of travelers is required.")
    @Min(value = 1, message = "At least one traveler is required.")
    @Max(value = 50, message = "Number of travelers cannot exceed 50.")
    private Integer numberOfTravelers;

    @Min(value = 1, message = "At least one room is required.")
    @Max(value = 20, message = "Number of rooms cannot exceed 20.")
    private Integer rooms;

    @Size(max = 1000, message = "Preferences must be 1000 characters or fewer.")
    private String preferences;

    @Size(max = 60, message = "Travel style must be 60 characters or fewer.")
    private String travelStyle;

    @Size(max = 500, message = "Accommodation preferences must be 500 characters or fewer.")
    private String accommodationPreferences;

    @Size(max = 40, message = "Language must be 40 characters or fewer.")
    private String language;

    public String getOrigin() {
        return origin;
    }

    public void setOrigin(String origin) {
        this.origin = origin;
    }

    public String getDestination() {
        return destination;
    }

    public void setDestination(String destination) {
        this.destination = destination;
    }

    public LocalDate getStartDate() {
        return startDate;
    }

    public void setStartDate(LocalDate startDate) {
        this.startDate = startDate;
    }

    public LocalDate getEndDate() {
        return endDate;
    }

    public void setEndDate(LocalDate endDate) {
        this.endDate = endDate;
    }

    public Double getBudget() {
        return budget;
    }

    public void setBudget(Double budget) {
        this.budget = budget;
    }

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        this.currency = currency;
    }

    public Integer getNumberOfTravelers() {
        return numberOfTravelers;
    }

    public void setNumberOfTravelers(Integer numberOfTravelers) {
        this.numberOfTravelers = numberOfTravelers;
    }

    public Integer getRooms() {
        return rooms;
    }

    public void setRooms(Integer rooms) {
        this.rooms = rooms;
    }

    public String getPreferences() {
        return preferences;
    }

    public void setPreferences(String preferences) {
        this.preferences = preferences;
    }

    public String getTravelStyle() {
        return travelStyle;
    }

    public void setTravelStyle(String travelStyle) {
        this.travelStyle = travelStyle;
    }

    public String getAccommodationPreferences() {
        return accommodationPreferences;
    }

    public void setAccommodationPreferences(String accommodationPreferences) {
        this.accommodationPreferences = accommodationPreferences;
    }

    public String getLanguage() {
        return language;
    }

    public void setLanguage(String language) {
        this.language = language;
    }
}