package com.smarttravelplanner.repository;

import java.util.List;
import java.util.Optional;

import com.smarttravelplanner.entity.Trip;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TripRepository extends JpaRepository<Trip, Long> {
    List<Trip> findAllByUser_IdOrderByIdDesc(Long userId);

    Optional<Trip> findByIdAndUser_Id(Long id, Long userId);
}