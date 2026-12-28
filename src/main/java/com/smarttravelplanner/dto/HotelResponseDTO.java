package com.smarttravelplanner.dto;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class HotelResponseDTO {
    private Long id;
    private String name;
    private String city;
    private String address;
    private String description;
    private int starRating;
    private String category;
    private BigDecimal averageRating;
    private int reviewCount;
    private boolean freeWifi;
    private boolean swimmingPool;
    private boolean parking;
    private boolean restaurant;
    private boolean airConditioning;
    private boolean breakfastIncluded;
    private String cancellationPolicy;
    private List<RoomResponseDTO> rooms = new ArrayList<>();
    private List<String> images = new ArrayList<>();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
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
    public List<RoomResponseDTO> getRooms() { return rooms; }
    public void setRooms(List<RoomResponseDTO> rooms) { this.rooms = rooms; }
    public List<String> getImages() { return images; }
    public void setImages(List<String> images) { this.images = images; }
}
