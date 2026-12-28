package com.smarttravelplanner.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import com.smarttravelplanner.entity.HotelBooking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface HotelBookingRepository extends JpaRepository<HotelBooking, Long> {
    List<HotelBooking> findByUserIdOrderByCreatedAtDesc(Long userId);
    Optional<HotelBooking> findByIdAndUserId(Long id, Long userId);

    @Query("""
            select coalesce(sum(b.rooms), 0)
            from HotelBooking b
            where b.room.id = :roomId
              and b.status <> com.smarttravelplanner.entity.BookingStatus.CANCELLED
              and b.checkIn < :checkOut
              and b.checkOut > :checkIn
            """)
    long sumOccupiedUnits(
            @Param("roomId") Long roomId,
            @Param("checkIn") LocalDate checkIn,
            @Param("checkOut") LocalDate checkOut);
}
