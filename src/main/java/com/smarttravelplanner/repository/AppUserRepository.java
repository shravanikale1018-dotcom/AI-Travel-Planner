package com.smarttravelplanner.repository;

import java.util.Optional;

import com.smarttravelplanner.entity.AppUser;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AppUserRepository extends JpaRepository<AppUser, Long> {
    Optional<AppUser> findByEmail(String email);
}