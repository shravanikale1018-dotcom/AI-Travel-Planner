package com.smarttravelplanner.service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarttravelplanner.dto.GeminiItineraryRequestDTO;
import com.smarttravelplanner.dto.GeminiItineraryResponseDTO;
import com.smarttravelplanner.dto.HotelResponseDTO;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class GeminiItineraryService {

    private final HotelService hotelService;
    private final ObjectMapper objectMapper;
    private final String apiKey;

    public GeminiItineraryService(
            HotelService hotelService,
            ObjectMapper objectMapper,
            @Value("${GEMINI_API_KEY:}") String apiKey) {
        this.hotelService = hotelService;
        this.objectMapper = objectMapper;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
    }

    public GeminiItineraryResponseDTO generate(GeminiItineraryRequestDTO request) {
        if (!request.getEndDate().isAfter(request.getStartDate())) {
            throw new IllegalArgumentException("End date must be after start date.");
        }

        List<HotelResponseDTO> hotels = hotelService.search(
                request.getDestination(),
                request.getStartDate(),
                request.getEndDate(),
                request.getTravelers(),
                request.getRooms());

        if (apiKey.isBlank()) {
            String fallback = "Deterministic itinerary unavailable from Gemini: "
                    + "plan " + request.getDestination() + " from "
                    + request.getStartDate() + " to " + request.getEndDate()
                    + " for " + request.getTravelers() + " travellers with a "
                    + request.getCurrency() + " " + request.getBudget() + " budget.";
            return new GeminiItineraryResponseDTO(fallback, false, hotels);
        }

        try {
            String prompt = """
                    Create a concise day-wise travel itinerary for the following trip.
                    Return clear day headings and practical suggestions. Do not invent live hotel availability or confirmed prices.
                    Origin: %s
                    Destination: %s
                    Dates: %s to %s
                    Travellers: %d
                    Rooms: %d
                    Budget: %s %.2f
                    Interests: %s
                    """.formatted(
                    request.getOrigin(),
                    request.getDestination(),
                    request.getStartDate(),
                    request.getEndDate(),
                    request.getTravelers(),
                    request.getRooms(),
                    request.getCurrency(),
                    request.getBudget(),
                    request.getInterests() == null ? "General sightseeing" : request.getInterests());

            String requestJson = objectMapper.writeValueAsString(java.util.Map.of(
                    "contents", List.of(java.util.Map.of(
                            "parts", List.of(java.util.Map.of("text", prompt))))));
            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" + apiKey))
                    .timeout(Duration.ofSeconds(30))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(requestJson))
                    .build();

            HttpResponse<String> response = HttpClient.newHttpClient().send(
                    httpRequest,
                    HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new IllegalStateException("Gemini service returned HTTP " + response.statusCode());
            }

            JsonNode root = objectMapper.readTree(response.body());
            JsonNode text = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
            String itinerary = text.isMissingNode() ? "Gemini returned no itinerary text." : text.asText();
            return new GeminiItineraryResponseDTO(itinerary, true, hotels);
        } catch (Exception exception) {
            String fallback = "Gemini is temporarily unavailable. "
                    + "Use the budget and hotel inventory below to complete the "
                    + request.getDestination() + " trip plan.";
            return new GeminiItineraryResponseDTO(fallback, false, hotels);
        }
    }
}
