package com.smarttravelplanner.config;

import java.math.BigDecimal;

import com.smarttravelplanner.entity.Hotel;
import com.smarttravelplanner.entity.Room;
import com.smarttravelplanner.repository.HotelRepository;
import com.smarttravelplanner.repository.RoomRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class SampleHotelDataSeeder implements ApplicationRunner {

    private final HotelRepository hotelRepository;
    private final RoomRepository roomRepository;

    public SampleHotelDataSeeder(HotelRepository hotelRepository, RoomRepository roomRepository) {
        this.hotelRepository = hotelRepository;
        this.roomRepository = roomRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (hotelRepository.count() > 0) return;
        seed("The Courtyard Palace", "Jaipur", "MI Road, Jaipur, Rajasthan",
                "A refined heritage-style stay with central-city access.", 4,
                new BigDecimal("4.6"), 320, 4850);
        seed("Lakeview Residency", "Udaipur", "Lake Pichola Road, Udaipur, Rajasthan",
                "Comfortable rooms near the lake and Old City attractions.", 3,
                new BigDecimal("4.4"), 214, 3900);
        seed("Monsoon Garden Hotel", "Pune", "Deccan, Pune, Maharashtra",
                "Modern rooms, reliable work amenities, and easy city transport.", 4,
                new BigDecimal("4.5"), 188, 4200);
    }

    private void seed(
            String name,
            String city,
            String address,
            String description,
            int stars,
            BigDecimal rating,
            int reviewCount,
            int basePrice) {
        Hotel hotel = new Hotel();
        hotel.setName(name);
        hotel.setCity(city);
        hotel.setAddress(address);
        hotel.setDescription(description);
        hotel.setStarRating(stars);
        hotel.setCategory("Hotel");
        hotel.setAverageRating(rating);
        hotel.setReviewCount(reviewCount);
        hotel.setFreeWifi(true);
        hotel.setSwimmingPool(stars >= 4);
        hotel.setParking(true);
        hotel.setRestaurant(true);
        hotel.setAirConditioning(true);
        hotel.setBreakfastIncluded(true);
        hotel.setCancellationPolicy("Free cancellation before 24 hours of check-in.");
        hotel.setActive(true);
        hotel.setSampleData(true);
        hotel = hotelRepository.save(hotel);

        Room standard = new Room();
        standard.setHotel(hotel);
        standard.setName("Standard Double Room");
        standard.setRoomType("Standard");
        standard.setPricePerNight(BigDecimal.valueOf(basePrice));
        standard.setMaxAdults(2);
        standard.setMaxChildren(2);
        standard.setTotalUnits(8);
        standard.setDescription("Comfortable double room with Wi-Fi and breakfast.");
        standard.setActive(true);
        roomRepository.save(standard);

        Room deluxe = new Room();
        deluxe.setHotel(hotel);
        deluxe.setName("Deluxe Family Room");
        deluxe.setRoomType("Deluxe");
        deluxe.setPricePerNight(BigDecimal.valueOf(basePrice + 2200));
        deluxe.setMaxAdults(4);
        deluxe.setMaxChildren(3);
        deluxe.setTotalUnits(4);
        deluxe.setDescription("Spacious family room with lounge seating.");
        deluxe.setActive(true);
        roomRepository.save(deluxe);
    }
}
