
package com.smarttravelplanner.service;

import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

import com.smarttravelplanner.dto.TripRequestDTO;
import com.smarttravelplanner.dto.TripResponseDTO;
import com.smarttravelplanner.entity.AgentExecutionLog;
import com.smarttravelplanner.entity.AppUser;
import com.smarttravelplanner.entity.Trip;
import com.smarttravelplanner.entity.TripPlan;
import com.smarttravelplanner.exception.ResourceNotFoundException;
import com.smarttravelplanner.repository.AgentExecutionLogRepository;
import com.smarttravelplanner.repository.AppUserRepository;
import com.smarttravelplanner.repository.TripPlanRepository;
import com.smarttravelplanner.repository.TripRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TripService {

    private final TripRepository tripRepository;
    private final AppUserRepository appUserRepository;
    private final TripPlanRepository tripPlanRepository;
    private final AgentExecutionLogRepository agentExecutionLogRepository;

    public TripService(
            TripRepository tripRepository,
            AppUserRepository appUserRepository,
            TripPlanRepository tripPlanRepository,
            AgentExecutionLogRepository agentExecutionLogRepository) {
        this.tripRepository = tripRepository;
        this.appUserRepository = appUserRepository;
        this.tripPlanRepository = tripPlanRepository;
        this.agentExecutionLogRepository = agentExecutionLogRepository;
    }

    @Transactional
    public TripResponseDTO createTrip(TripRequestDTO request, Long userId) {
        validateDates(request);
        AppUser user = appUserRepository.findById(userId)
                .orElseThrow(() -> new IllegalStateException("Authenticated user no longer exists."));
        Trip trip = new Trip();
        trip.setUser(user);
        applyRequestFields(trip, request);
        return convertToResponse(tripRepository.save(trip));
    }

    @Transactional(readOnly = true)
    public List<TripResponseDTO> getAllTrips(Long userId) {
        return tripRepository.findAllByUser_IdOrderByIdDesc(userId)
                .stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public TripResponseDTO getTripById(Long tripId, Long userId) {
        Trip trip = tripRepository.findByIdAndUser_Id(tripId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Trip not found."));
        return convertToResponse(trip);
    }

    @Transactional
    public TripResponseDTO updateTrip(Long tripId, TripRequestDTO request, Long userId) {
        validateDates(request);
        Trip trip = tripRepository.findByIdAndUser_Id(tripId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Trip not found."));
        applyRequestFields(trip, request);
        return convertToResponse(tripRepository.save(trip));
    }

    @Transactional
    public void deleteTrip(Long tripId, Long userId) {
        Trip trip = tripRepository.findByIdAndUser_Id(tripId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Trip not found."));

        // Preserve execution logs while cleanly removing foreign-key links.
        List<AgentExecutionLog> tripLogs =
                agentExecutionLogRepository.findAllByUser_IdAndTrip_IdOrderByIdDesc(userId, tripId);
        for (AgentExecutionLog log : tripLogs) {
            log.setTrip(null);
        }
        if (!tripLogs.isEmpty()) {
            agentExecutionLogRepository.saveAll(tripLogs);
        }

        List<TripPlan> plans = tripPlanRepository.findAllByUser_IdAndTrip_IdOrderByIdDesc(userId, tripId);
        for (TripPlan plan : plans) {
            List<AgentExecutionLog> planLogs =
                    agentExecutionLogRepository.findAllByUser_IdAndPlan_IdOrderByIdDesc(userId, plan.getId());
            for (AgentExecutionLog log : planLogs) {
                log.setPlan(null);
            }
            if (!planLogs.isEmpty()) {
                agentExecutionLogRepository.saveAll(planLogs);
            }
        }
        if (!plans.isEmpty()) {
            tripPlanRepository.deleteAll(plans);
        }

        tripRepository.delete(trip);
    }

    private void validateDates(TripRequestDTO request) {
        if (request.getStartDate() != null
                && request.getEndDate() != null
                && request.getEndDate().isBefore(request.getStartDate())) {
            throw new IllegalArgumentException("Return date must be on or after the departure date.");
        }
    }

    private void applyRequestFields(Trip trip, TripRequestDTO request) {
        trip.setOrigin(trimOrNull(request.getOrigin()));
        trip.setDestination(request.getDestination().trim());
        trip.setStartDate(request.getStartDate());
        trip.setEndDate(request.getEndDate());
        trip.setBudget(request.getBudget());
        String currency = trimOrNull(request.getCurrency());
        trip.setCurrency(currency == null ? "INR" : currency.toUpperCase(Locale.ROOT));
        trip.setNumberOfTravelers(request.getNumberOfTravelers());
        trip.setRooms(request.getRooms() == null ? 1 : request.getRooms());
        trip.setPreferences(trimOrNull(request.getPreferences()));
        trip.setTravelStyle(trimOrNull(request.getTravelStyle()));
        trip.setAccommodationPreferences(trimOrNull(request.getAccommodationPreferences()));
        String language = trimOrNull(request.getLanguage());
        trip.setLanguage(language == null ? "English" : language);
    }

    private String trimOrNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private TripResponseDTO convertToResponse(Trip trip) {
        TripResponseDTO response = new TripResponseDTO();
        response.setId(trip.getId());
        response.setOrigin(trip.getOrigin());
        response.setDestination(trip.getDestination());
        response.setStartDate(trip.getStartDate());
        response.setEndDate(trip.getEndDate());
        response.setBudget(trip.getBudget());
        response.setCurrency(trip.getCurrency());
        response.setNumberOfTravelers(trip.getNumberOfTravelers());
        response.setRooms(trip.getRooms());
        response.setPreferences(trip.getPreferences());
        response.setTravelStyle(trip.getTravelStyle());
        response.setAccommodationPreferences(trip.getAccommodationPreferences());
        response.setLanguage(trip.getLanguage());
        response.setCreatedAt(trip.getCreatedAt());
        response.setUpdatedAt(trip.getUpdatedAt());
        return response;
    }
}