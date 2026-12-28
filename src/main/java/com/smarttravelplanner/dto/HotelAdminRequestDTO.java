package com.smarttravelplanner.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class HotelAdminRequestDTO {
    @NotBlank @Size(max = 160) private String name;
    @NotBlank @Size(max = 80) private String city;
    @NotBlank @Size(max = 240) private String address;
    @NotBlank @Size(max = 4000) private String description;
    @Min(1) @Max(5) private int starRating = 3;
    @NotBlank @Size(max = 40) private String category = "Hotel";
    private BigDecimal averageRating = BigDecimal.ZERO;
    private int reviewCount;
    private boolean freeWifi;
    private boolean swimmingPool;
    private boolean parking;
    private boolean restaurant;
    private boolean airConditioning;
    private boolean breakfastIncluded;
    @NotBlank @Size(max = 500) private String cancellationPolicy = "Free cancellation conditions apply.";
    private boolean active = true;

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public int getStarRating() { return starRating; }
    public void setStarRating(int starRating) { this.starRating = starRating; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public BigDecimal getAverageRating() { return averageRating; }
    public void setAverageRating(BigDecimal averageRating) { this.averageRating = averageRating; }
    public int getReviewCount() { return reviewCount; }
    public void setReviewCount(int reviewCount) { this.reviewCount = reviewCount; }
    public boolean isFreeWifi() { return freeWifi; }
    public void setFreeWifi(boolean freeWifi) { this.freeWifi = freeWifi; }
    public boolean isSwimmingPool() { return swimmingPool; }
    public void setSwimmingPool(boolean swimmingPool) { this.swimmingPool = swimmingPool; }
    public boolean isParking() { return parking; }
    public void setParking(boolean parking) { this.parking = parking; }
    public boolean isRestaurant() { return restaurant; }
    public void setRestaurant(boolean restaurant) { this.restaurant = restaurant; }
    public boolean isAirConditioning() { return airConditioning; }
    public void setAirConditioning(boolean airConditioning) { this.airConditioning = airConditioning; }
    public boolean isBreakfastIncluded() { return breakfastIncluded; }
    public void setBreakfastIncluded(boolean breakfastIncluded) { this.breakfastIncluded = breakfastIncluded; }
    public String getCancellationPolicy() { return cancellationPolicy; }
    public void setCancellationPolicy(String cancellationPolicy) { this.cancellationPolicy = cancellationPolicy; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
