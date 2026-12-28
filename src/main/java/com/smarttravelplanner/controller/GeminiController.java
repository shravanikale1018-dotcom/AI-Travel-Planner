package com.smarttravelplanner.controller;

import com.smarttravelplanner.dto.GeminiItineraryRequestDTO;
import com.smarttravelplanner.dto.GeminiItineraryResponseDTO;
import com.smarttravelplanner.service.GeminiItineraryService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ai")
public class GeminiController {

    private final GeminiItineraryService geminiItineraryService;

    public GeminiController(GeminiItineraryService geminiItineraryService) {
        this.geminiItineraryService = geminiItineraryService;
    }

    @PostMapping("/itinerary")
    public ResponseEntity<GeminiItineraryResponseDTO> generate(
            @Valid @RequestBody GeminiItineraryRequestDTO request) {
        return ResponseEntity.ok(geminiItineraryService.generate(request));
    }
}
