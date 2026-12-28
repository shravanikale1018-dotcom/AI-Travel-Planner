package com.smarttravelplanner.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public class GeminiItineraryRequestDTO {
    @NotBlank @Size(max = 120) private String origin;
    @NotBlank @Size(max = 160) private String destination;
    @NotNull private LocalDate startDate;
    @NotNull private LocalDate endDate;
    @Positive private double budget;
    @Size(max = 8) private String currency = "INR";
    @Positive private int travelers = 1;
    @Positive private int rooms = 1;
    @Size(max = 500) private String interests;

    public String getOrigin() { return origin; }
    public void setOrigin(String origin) { this.origin = origin; }
    public String getDestination() { return destination; }
    public void setDestination(String destination) { this.destination = destination; }
    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }
    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; }
    public double getBudget() { return budget; }
    public void setBudget(double budget) { this.budget = budget; }
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }
    public int getTravelers() { return travelers; }
    public void setTravelers(int travelers) { this.travelers = travelers; }
    public int getRooms() { return rooms; }
    public void setRooms(int rooms) { this.rooms = rooms; }
    public String getInterests() { return interests; }
    public void setInterests(String interests) { this.interests = interests; }
}
