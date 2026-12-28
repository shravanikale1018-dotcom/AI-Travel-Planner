package com.smarttravelplanner.repository;

import java.util.List;

import com.smarttravelplanner.entity.TripExpense;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TripExpenseRepository extends JpaRepository<TripExpense, Long> {
    List<TripExpense> findByTripIdOrderByCreatedAtDesc(Long tripId);
    void deleteByIdAndTripId(Long id, Long tripId);
}
