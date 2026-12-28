package com.smarttravelplanner.repository;

import java.util.List;

import com.smarttravelplanner.entity.Hotel;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HotelRepository extends JpaRepository<Hotel, Long> {
    List<Hotel> findByActiveTrueAndCityContainingIgnoreCaseOrderByAverageRatingDesc(String city);
    List<Hotel> findByActiveTrueOrderByAverageRatingDesc();
}
