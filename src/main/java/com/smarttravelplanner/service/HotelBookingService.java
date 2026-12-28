package com.smarttravelplanner.service;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

import com.smarttravelplanner.dto.HotelBookingRequestDTO;
import com.smarttravelplanner.dto.HotelBookingResponseDTO;
import com.smarttravelplanner.entity.AppUser;
import com.smarttravelplanner.entity.BookingStatus;
import com.smarttravelplanner.entity.HotelBooking;
import com.smarttravelplanner.entity.PaymentStatus;
import com.smarttravelplanner.entity.Room;
import com.smarttravelplanner.exception.AuthException;
import com.smarttravelplanner.exception.ResourceNotFoundException;
import com.smarttravelplanner.repository.AppUserRepository;
import com.smarttravelplanner.repository.HotelBookingRepository;
import com.smarttravelplanner.repository.RoomRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class HotelBookingService {

    private final HotelBookingRepository bookingRepository;
    private final RoomRepository roomRepository;
    private final AppUserRepository userRepository;

    public HotelBookingService(
            HotelBookingRepository bookingRepository,
            RoomRepository roomRepository,
            AppUserRepository userRepository) {
        this.bookingRepository = bookingRepository;
        this.roomRepository = roomRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public HotelBookingResponseDTO createBooking(Long userId, HotelBookingRequestDTO request) {
        if (!request.getCheckOut().isAfter(request.getCheckIn())) {
            throw new IllegalArgumentException("Check-out date must be after check-in date.");
        }
        if (request.getCheckIn().isBefore(LocalDate.now())) {
            throw new IllegalArgumentException("Check-in date cannot be in the past.");
        }

        Room room = roomRepository.findByIdForUpdate(request.getRoomId()).orElseThrow(() ->
                new ResourceNotFoundException("Room not found."));
        if (!room.isActive()) throw new ResourceNotFoundException("Room is not available.");
        if (request.getAdults() > room.getMaxAdults() * request.getRooms()
                || request.getChildren() > room.getMaxChildren() * request.getRooms()) {
            throw new IllegalArgumentException("Guest count exceeds this room selection.");
        }

        long occupied = bookingRepository.sumOccupiedUnits(
                room.getId(), request.getCheckIn(), request.getCheckOut());
        long remaining = room.getTotalUnits() - occupied;
        if (remaining < request.getRooms()) {
            throw new AuthException(HttpStatus.CONFLICT,
                    "Not enough room units are available for these dates.");
        }

        AppUser user = userRepository.findById(userId).orElseThrow(() ->
                new ResourceNotFoundException("User not found."));
        long nights = ChronoUnit.DAYS.between(request.getCheckIn(), request.getCheckOut());
        BigDecimal total = room.getPricePerNight()
                .multiply(BigDecimal.valueOf(nights))
                .multiply(BigDecimal.valueOf(request.getRooms()));

        HotelBooking booking = new HotelBooking();
        booking.setUser(user);
        booking.setRoom(room);
        booking.setCheckIn(request.getCheckIn());
        booking.setCheckOut(request.getCheckOut());
        booking.setAdults(request.getAdults());
        booking.setChildren(request.getChildren());
        booking.setRooms(request.getRooms());
        booking.setTotalAmount(total);
        booking.setStatus(BookingStatus.CONFIRMED);
        booking.setPaymentStatus(PaymentStatus.RECORDED);
        return toResponse(bookingRepository.save(booking));
    }

    @Transactional(readOnly = true)
    public List<HotelBookingResponseDTO> getHistory(Long userId) {
        return bookingRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public HotelBookingResponseDTO cancel(Long userId, Long bookingId) {
        HotelBooking booking = bookingRepository.findByIdAndUserId(bookingId, userId).orElseThrow(() ->
                new ResourceNotFoundException("Booking not found."));
        if (booking.getStatus() != BookingStatus.CANCELLED) {
            booking.setStatus(BookingStatus.CANCELLED);
            booking.setPaymentStatus(PaymentStatus.VOIDED);
            booking.setCancelledAt(Instant.now());
            bookingRepository.save(booking);
        }
        return toResponse(booking);
    }

    @Transactional(readOnly = true)
    public List<HotelBookingResponseDTO> getAllBookings() {
        return bookingRepository.findAll().stream()
                .sorted((left, right) -> right.getCreatedAt().compareTo(left.getCreatedAt()))
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public HotelBookingResponseDTO cancelByAdmin(Long bookingId) {
        HotelBooking booking = bookingRepository.findById(bookingId).orElseThrow(() ->
                new ResourceNotFoundException("Booking not found."));
        if (booking.getStatus() != BookingStatus.CANCELLED) {
            booking.setStatus(BookingStatus.CANCELLED);
            booking.setPaymentStatus(PaymentStatus.VOIDED);
            booking.setCancelledAt(Instant.now());
            bookingRepository.save(booking);
        }
        return toResponse(booking);
    }

    private HotelBookingResponseDTO toResponse(HotelBooking booking) {
        HotelBookingResponseDTO response = new HotelBookingResponseDTO();
        response.setId(booking.getId());
        response.setHotelId(booking.getRoom().getHotel().getId());
        response.setHotelName(booking.getRoom().getHotel().getName());
        response.setRoomId(booking.getRoom().getId());
        response.setRoomName(booking.getRoom().getName());
        response.setCity(booking.getRoom().getHotel().getCity());
        response.setCheckIn(booking.getCheckIn());
        response.setCheckOut(booking.getCheckOut());
        response.setAdults(booking.getAdults());
        response.setChildren(booking.getChildren());
        response.setRooms(booking.getRooms());
        response.setTotalAmount(booking.getTotalAmount());
        response.setStatus(booking.getStatus());
        response.setPaymentStatus(booking.getPaymentStatus());
        response.setCreatedAt(booking.getCreatedAt());
        response.setCancelledAt(booking.getCancelledAt());
        return response;
    }
}
