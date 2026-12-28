package com.smarttravelplanner.dto;

import java.util.List;

public class GeminiItineraryResponseDTO {
    private String itineraryText;
    private boolean geminiUsed;
    private List<HotelResponseDTO> hotelRecommendations;

    public GeminiItineraryResponseDTO(
            String itineraryText,
            boolean geminiUsed,
            List<HotelResponseDTO> hotelRecommendations) {
        this.itineraryText = itineraryText;
        this.geminiUsed = geminiUsed;
        this.hotelRecommendations = hotelRecommendations;
    }

    public String getItineraryText() { return itineraryText; }
    public boolean isGeminiUsed() { return geminiUsed; }
    public List<HotelResponseDTO> getHotelRecommendations() { return hotelRecommendations; }
}
