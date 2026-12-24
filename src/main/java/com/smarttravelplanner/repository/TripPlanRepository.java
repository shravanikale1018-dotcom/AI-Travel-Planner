package com.smarttravelplanner.repository;

import java.util.List;
import java.util.Optional;

import com.smarttravelplanner.entity.TripPlan;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TripPlanRepository extends JpaRepository<TripPlan, Long> {
    List<TripPlan> findAllByUser_IdOrderByIdDesc(Long userId);

    List<TripPlan> findAllByUser_IdAndTrip_IdOrderByIdDesc(Long userId, Long tripId);

    Optional<TripPlan> findByIdAndUser_Id(Long id, Long userId);
}
