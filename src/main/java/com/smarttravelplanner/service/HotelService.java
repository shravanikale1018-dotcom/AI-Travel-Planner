package com.smarttravelplanner.service;

import java.time.LocalDate;
import java.util.List;

import com.smarttravelplanner.dto.HotelResponseDTO;
import com.smarttravelplanner.dto.RoomResponseDTO;
import com.smarttravelplanner.entity.Hotel;
import com.smarttravelplanner.entity.HotelImage;
import com.smarttravelplanner.entity.Room;
import com.smarttravelplanner.exception.ResourceNotFoundException;
import com.smarttravelplanner.repository.HotelRepository;
import com.smarttravelplanner.repository.RoomRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class HotelService {

    private final HotelRepository hotelRepository;
    private final RoomRepository roomRepository;

    public HotelService(HotelRepository hotelRepository, RoomRepository roomRepository) {
        this.hotelRepository = hotelRepository;
        this.roomRepository = roomRepository;
    }

    @Transactional(readOnly = true)
    public List<HotelResponseDTO> search(
            String city,
            LocalDate checkIn,
            LocalDate checkOut,
            Integer adults,
            Integer roomsRequested) {
        if (checkIn != null && checkOut != null && !checkOut.isAfter(checkIn)) {
            throw new IllegalArgumentException("Check-out date must be after check-in date.");
        }
        if (adults != null && adults < 1) {
            throw new IllegalArgumentException("At least one adult is required.");
        }
        if (roomsRequested != null && roomsRequested < 1) {
            throw new IllegalArgumentException("At least one room is required.");
        }

        List<Hotel> hotels = city == null || city.isBlank()
                ? hotelRepository.findByActiveTrueOrderByAverageRatingDesc()
                : hotelRepository.findByActiveTrueAndCityContainingIgnoreCaseOrderByAverageRatingDesc(city.trim());
        int adultsPerRoom = adults == null || roomsRequested == null
                ? 1
                : Math.max(1, (adults + roomsRequested - 1) / roomsRequested);

        return hotels.stream()
                .map(hotel -> toResponse(hotel, adultsPerRoom))
                .filter(hotel -> roomsRequested == null || !hotel.getRooms().isEmpty())
                .toList();
    }

    @Transactional(readOnly = true)
    public HotelResponseDTO getById(Long id) {
        Hotel hotel = hotelRepository.findById(id).orElseThrow(() ->
                new ResourceNotFoundException("Hotel not found."));
        if (!hotel.isActive()) throw new ResourceNotFoundException("Hotel not found.");
        return toResponse(hotel, 1);
    }

    private HotelResponseDTO toResponse(Hotel hotel, int adultsPerRoom) {
        HotelResponseDTO response = new HotelResponseDTO();
        response.setId(hotel.getId());
        response.setName(hotel.getName());
        response.setCity(hotel.getCity());
        response.setAddress(hotel.getAddress());
        response.setDescription(hotel.getDescription());
        response.setStarRating(hotel.getStarRating());
        response.setCategory(hotel.getCategory());
        response.setAverageRating(hotel.getAverageRating());
        response.setReviewCount(hotel.getReviewCount());
        response.setFreeWifi(hotel.isFreeWifi());
        response.setSwimmingPool(hotel.isSwimmingPool());
        response.setParking(hotel.isParking());
        response.setRestaurant(hotel.isRestaurant());
        response.setAirConditioning(hotel.isAirConditioning());
        response.setBreakfastIncluded(hotel.isBreakfastIncluded());
        response.setCancellationPolicy(hotel.getCancellationPolicy());
        response.setRooms(roomRepository.findByHotelIdAndActiveTrueOrderByPricePerNightAsc(hotel.getId())
                .stream()
                .filter(room -> room.getMaxAdults() >= adultsPerRoom && room.getTotalUnits() > 0)
                .map(this::toRoomResponse)
                .toList());
        response.setImages(hotel.getImages().stream()
                .sorted(java.util.Comparator.comparingInt(HotelImage::getSortOrder))
                .map(HotelImage::getImageUrl)
                .toList());
        return response;
    }

    private RoomResponseDTO toRoomResponse(Room room) {
        RoomResponseDTO response = new RoomResponseDTO();
        response.setId(room.getId());
        response.setName(room.getName());
        response.setRoomType(room.getRoomType());
        response.setPricePerNight(room.getPricePerNight());
        response.setMaxAdults(room.getMaxAdults());
        response.setMaxChildren(room.getMaxChildren());
        response.setTotalUnits(room.getTotalUnits());
        response.setDescription(room.getDescription());
        return response;
    }
}
