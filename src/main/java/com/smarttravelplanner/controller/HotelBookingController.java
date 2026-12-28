package com.smarttravelplanner.controller;

import java.util.List;

import com.smarttravelplanner.dto.HotelBookingRequestDTO;
import com.smarttravelplanner.dto.HotelBookingResponseDTO;
import com.smarttravelplanner.security.TravelUserPrincipal;
import com.smarttravelplanner.service.HotelBookingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/bookings")
public class HotelBookingController {

    private final HotelBookingService bookingService;

    public HotelBookingController(HotelBookingService bookingService) {
        this.bookingService = bookingService;
    }

    @GetMapping
    public ResponseEntity<List<HotelBookingResponseDTO>> history(
            @AuthenticationPrincipal TravelUserPrincipal principal) {
        return ResponseEntity.ok(bookingService.getHistory(principal.getUserId()));
    }

    @PostMapping
    public ResponseEntity<HotelBookingResponseDTO> create(
            @Valid @RequestBody HotelBookingRequestDTO request,
            @AuthenticationPrincipal TravelUserPrincipal principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(bookingService.createBooking(principal.getUserId(), request));
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<HotelBookingResponseDTO> cancel(
            @PathVariable Long id,
            @AuthenticationPrincipal TravelUserPrincipal principal) {
        return ResponseEntity.ok(bookingService.cancel(principal.getUserId(), id));
    }
}
