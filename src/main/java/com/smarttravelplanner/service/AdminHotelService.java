package com.smarttravelplanner.service;

import com.smarttravelplanner.dto.HotelAdminRequestDTO;
import com.smarttravelplanner.dto.HotelResponseDTO;
import com.smarttravelplanner.dto.RoomAdminRequestDTO;
import com.smarttravelplanner.dto.RoomResponseDTO;
import com.smarttravelplanner.entity.Hotel;
import com.smarttravelplanner.entity.Room;
import com.smarttravelplanner.exception.ResourceNotFoundException;
import com.smarttravelplanner.repository.HotelRepository;
import com.smarttravelplanner.repository.RoomRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminHotelService {

    private final HotelRepository hotelRepository;
    private final RoomRepository roomRepository;
    private final HotelService hotelService;

    public AdminHotelService(
            HotelRepository hotelRepository,
            RoomRepository roomRepository,
            HotelService hotelService) {
        this.hotelRepository = hotelRepository;
        this.roomRepository = roomRepository;
        this.hotelService = hotelService;
    }

    @Transactional
    public HotelResponseDTO createHotel(HotelAdminRequestDTO request) {
        Hotel hotel = applyHotel(new Hotel(), request);
        hotel.setSampleData(false);
        return hotelService.getById(hotelRepository.save(hotel).getId());
    }

    @Transactional
    public HotelResponseDTO updateHotel(Long id, HotelAdminRequestDTO request) {
        Hotel hotel = hotelRepository.findById(id).orElseThrow(() ->
                new ResourceNotFoundException("Hotel not found."));
        applyHotel(hotel, request);
        return hotelService.getById(hotelRepository.save(hotel).getId());
    }

    @Transactional
    public RoomResponseDTO createRoom(Long hotelId, RoomAdminRequestDTO request) {
        Hotel hotel = hotelRepository.findById(hotelId).orElseThrow(() ->
                new ResourceNotFoundException("Hotel not found."));
        return toRoomResponse(roomRepository.save(applyRoom(new Room(), hotel, request)));
    }

    @Transactional
    public RoomResponseDTO updateRoom(Long roomId, RoomAdminRequestDTO request) {
        Room room = roomRepository.findById(roomId).orElseThrow(() ->
                new ResourceNotFoundException("Room not found."));
        return toRoomResponse(roomRepository.save(applyRoom(room, room.getHotel(), request)));
    }

    private Hotel applyHotel(Hotel hotel, HotelAdminRequestDTO request) {
        hotel.setName(request.getName().trim());
        hotel.setCity(request.getCity().trim());
        hotel.setAddress(request.getAddress().trim());
        hotel.setDescription(request.getDescription().trim());
        hotel.setStarRating(request.getStarRating());
        hotel.setCategory(request.getCategory().trim());
        hotel.setAverageRating(request.getAverageRating());
        hotel.setReviewCount(request.getReviewCount());
        hotel.setFreeWifi(request.isFreeWifi());
        hotel.setSwimmingPool(request.isSwimmingPool());
        hotel.setParking(request.isParking());
        hotel.setRestaurant(request.isRestaurant());
        hotel.setAirConditioning(request.isAirConditioning());
        hotel.setBreakfastIncluded(request.isBreakfastIncluded());
        hotel.setCancellationPolicy(request.getCancellationPolicy().trim());
        hotel.setActive(request.isActive());
        return hotel;
    }

    private Room applyRoom(Room room, Hotel hotel, RoomAdminRequestDTO request) {
        room.setHotel(hotel);
        room.setName(request.getName().trim());
        room.setRoomType(request.getRoomType().trim());
        room.setPricePerNight(request.getPricePerNight());
        room.setMaxAdults(request.getMaxAdults());
        room.setMaxChildren(request.getMaxChildren());
        room.setTotalUnits(request.getTotalUnits());
        room.setDescription(request.getDescription());
        room.setActive(request.isActive());
        return room;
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
