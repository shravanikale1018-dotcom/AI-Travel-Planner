package com.smarttravelplanner.repository;

import java.util.Optional;

import com.smarttravelplanner.entity.AuthRateLimit;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AuthRateLimitRepository extends JpaRepository<AuthRateLimit, String> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select bucket from AuthRateLimit bucket where bucket.bucketKey = :bucketKey")
    Optional<AuthRateLimit> findByKeyForUpdate(@Param("bucketKey") String bucketKey);
}