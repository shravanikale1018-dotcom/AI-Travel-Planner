
package com.smarttravelplanner.controller;

import java.util.List;

import com.smarttravelplanner.dto.TripRequestDTO;
import com.smarttravelplanner.dto.TripResponseDTO;
import com.smarttravelplanner.security.TravelUserPrincipal;
import com.smarttravelplanner.service.TripService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/trips")
public class TripController {

    private final TripService tripService;

    public TripController(TripService tripService) {
        this.tripService = tripService;
    }

    @PostMapping
    public ResponseEntity<TripResponseDTO> createTrip(
            @Valid @RequestBody TripRequestDTO request,
            @AuthenticationPrincipal TravelUserPrincipal principal) {
        TripResponseDTO response = tripService.createTrip(request, principal.getUserId());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<List<TripResponseDTO>> getAllTrips(
            @AuthenticationPrincipal TravelUserPrincipal principal) {
        return ResponseEntity.ok(tripService.getAllTrips(principal.getUserId()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<TripResponseDTO> getTripById(
            @PathVariable Long id,
            @AuthenticationPrincipal TravelUserPrincipal principal) {
        return ResponseEntity.ok(tripService.getTripById(id, principal.getUserId()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<TripResponseDTO> updateTrip(
            @PathVariable Long id,
            @Valid @RequestBody TripRequestDTO request,
            @AuthenticationPrincipal TravelUserPrincipal principal) {
        return ResponseEntity.ok(tripService.updateTrip(id, request, principal.getUserId()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTrip(
            @PathVariable Long id,
            @AuthenticationPrincipal TravelUserPrincipal principal) {
        tripService.deleteTrip(id, principal.getUserId());
        return ResponseEntity.noContent().build();
    }
}