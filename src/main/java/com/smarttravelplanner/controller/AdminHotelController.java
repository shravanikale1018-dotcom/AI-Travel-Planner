package com.smarttravelplanner.controller;

import com.smarttravelplanner.dto.HotelAdminRequestDTO;
import com.smarttravelplanner.dto.HotelResponseDTO;
import com.smarttravelplanner.dto.RoomAdminRequestDTO;
import com.smarttravelplanner.dto.RoomResponseDTO;
import com.smarttravelplanner.dto.HotelBookingResponseDTO;
import com.smarttravelplanner.service.AdminHotelService;
import com.smarttravelplanner.service.HotelBookingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.GetMapping;

@RestController
@RequestMapping("/api/admin")
public class AdminHotelController {

    private final AdminHotelService adminHotelService;
    private final HotelBookingService hotelBookingService;

    public AdminHotelController(
            AdminHotelService adminHotelService,
            HotelBookingService hotelBookingService) {
        this.adminHotelService = adminHotelService;
        this.hotelBookingService = hotelBookingService;
    }

    @PostMapping("/hotels")
    public ResponseEntity<HotelResponseDTO> createHotel(@Valid @RequestBody HotelAdminRequestDTO request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminHotelService.createHotel(request));
    }

    @PutMapping("/hotels/{id}")
    public ResponseEntity<HotelResponseDTO> updateHotel(
            @PathVariable Long id,
            @Valid @RequestBody HotelAdminRequestDTO request) {
        return ResponseEntity.ok(adminHotelService.updateHotel(id, request));
    }

    @PostMapping("/hotels/{hotelId}/rooms")
    public ResponseEntity<RoomResponseDTO> createRoom(
            @PathVariable Long hotelId,
            @Valid @RequestBody RoomAdminRequestDTO request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminHotelService.createRoom(hotelId, request));
    }

    @PutMapping("/rooms/{roomId}")
    public ResponseEntity<RoomResponseDTO> updateRoom(
            @PathVariable Long roomId,
            @Valid @RequestBody RoomAdminRequestDTO request) {
        return ResponseEntity.ok(adminHotelService.updateRoom(roomId, request));
    }

    @GetMapping("/bookings")
    public ResponseEntity<java.util.List<HotelBookingResponseDTO>> getBookings() {
        return ResponseEntity.ok(hotelBookingService.getAllBookings());
    }

    @PostMapping("/bookings/{id}/cancel")
    public ResponseEntity<HotelBookingResponseDTO> cancelBooking(@PathVariable Long id) {
        return ResponseEntity.ok(hotelBookingService.cancelByAdmin(id));
    }
}
