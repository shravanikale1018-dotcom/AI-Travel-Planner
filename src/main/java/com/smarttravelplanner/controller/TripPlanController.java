package com.smarttravelplanner.controller;

import java.util.List;

import com.smarttravelplanner.dto.TripPlanRequestDTO;
import com.smarttravelplanner.dto.TripPlanResponseDTO;
import com.smarttravelplanner.security.TravelUserPrincipal;
import com.smarttravelplanner.service.TripPlanService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/plans")
public class TripPlanController {

    private final TripPlanService tripPlanService;

    public TripPlanController(TripPlanService tripPlanService) {
        this.tripPlanService = tripPlanService;
    }

    @PostMapping
    public ResponseEntity<TripPlanResponseDTO> createPlan(
            @Valid @RequestBody TripPlanRequestDTO request,
            @AuthenticationPrincipal TravelUserPrincipal principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(tripPlanService.createPlan(request, principal.getUserId()));
    }

    @GetMapping
    public ResponseEntity<List<TripPlanResponseDTO>> getPlans(
            @RequestParam(required = false) Long tripId,
            @AuthenticationPrincipal TravelUserPrincipal principal) {
        return ResponseEntity.ok(tripPlanService.getPlans(principal.getUserId(), tripId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<TripPlanResponseDTO> getPlanById(
            @PathVariable Long id,
            @AuthenticationPrincipal TravelUserPrincipal principal) {
        return ResponseEntity.ok(tripPlanService.getPlanById(id, principal.getUserId()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePlan(
            @PathVariable Long id,
            @AuthenticationPrincipal TravelUserPrincipal principal) {
        tripPlanService.deletePlan(id, principal.getUserId());
        return ResponseEntity.noContent().build();
    }
}
