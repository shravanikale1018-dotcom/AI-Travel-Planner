package com.smarttravelplanner.service;

import java.util.List;
import java.util.stream.Collectors;

import com.smarttravelplanner.dto.TripPlanRequestDTO;
import com.smarttravelplanner.dto.TripPlanResponseDTO;
import com.smarttravelplanner.entity.AgentExecutionLog;
import com.smarttravelplanner.entity.AppUser;
import com.smarttravelplanner.entity.Trip;
import com.smarttravelplanner.entity.TripPlan;
import com.smarttravelplanner.exception.ResourceNotFoundException;
import com.smarttravelplanner.repository.AgentExecutionLogRepository;
import com.smarttravelplanner.repository.AppUserRepository;
import com.smarttravelplanner.repository.TripPlanRepository;
import com.smarttravelplanner.repository.TripRepository;
import com.smarttravelplanner.security.SensitiveDataSanitizer;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TripPlanService {

    private final TripPlanRepository tripPlanRepository;
    private final TripRepository tripRepository;
    private final AppUserRepository appUserRepository;
    private final AgentExecutionLogRepository agentExecutionLogRepository;

    public TripPlanService(
            TripPlanRepository tripPlanRepository,
            TripRepository tripRepository,
            AppUserRepository appUserRepository,
            AgentExecutionLogRepository agentExecutionLogRepository) {
        this.tripPlanRepository = tripPlanRepository;
        this.tripRepository = tripRepository;
        this.appUserRepository = appUserRepository;
        this.agentExecutionLogRepository = agentExecutionLogRepository;
    }

    @Transactional
    public TripPlanResponseDTO createPlan(TripPlanRequestDTO request, Long userId) {
        AppUser user = appUserRepository.findById(userId)
                .orElseThrow(() -> new IllegalStateException("Authenticated user no longer exists."));

        Trip linkedTrip = null;
        if (request.getTripId() != null) {
            linkedTrip = tripRepository.findByIdAndUser_Id(request.getTripId(), userId)
                    .orElseThrow(() -> new ResourceNotFoundException("Linked trip not found."));
        }

        TripPlan plan = new TripPlan();
        plan.setUser(user);
        plan.setTrip(linkedTrip);
        plan.setNetworkId(request.getNetworkId().trim());
        plan.setFrontAgent(request.getFrontAgent().trim());
        plan.setSummary(SensitiveDataSanitizer.redactAndTruncate(request.getSummary(), 2000));
        plan.setDestinationsJson(SensitiveDataSanitizer.redact(request.getDestinationsJson()));
        plan.setItineraryJson(SensitiveDataSanitizer.redact(request.getItineraryJson()));
        plan.setHotelsJson(SensitiveDataSanitizer.redact(request.getHotelsJson()));
        plan.setBudgetJson(SensitiveDataSanitizer.redact(request.getBudgetJson()));
        plan.setSavingsJson(SensitiveDataSanitizer.redact(request.getSavingsJson()));
        plan.setTipsJson(SensitiveDataSanitizer.redact(request.getTipsJson()));
        plan.setRawOutput(SensitiveDataSanitizer.redact(request.getRawOutput()));
        // Never allow client claims of verified bookings without a real booking backend.
        plan.setLiveHotelVerified(false);

        return toResponse(tripPlanRepository.save(plan));
    }

    @Transactional(readOnly = true)
    public List<TripPlanResponseDTO> getPlans(Long userId, Long tripId) {
        List<TripPlan> plans = tripId == null
                ? tripPlanRepository.findAllByUser_IdOrderByIdDesc(userId)
                : tripPlanRepository.findAllByUser_IdAndTrip_IdOrderByIdDesc(userId, tripId);
        return plans.stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public TripPlanResponseDTO getPlanById(Long planId, Long userId) {
        TripPlan plan = tripPlanRepository.findByIdAndUser_Id(planId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Travel plan not found."));
        return toResponse(plan);
    }

    @Transactional
    public void deletePlan(Long planId, Long userId) {
        TripPlan plan = tripPlanRepository.findByIdAndUser_Id(planId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Travel plan not found."));

        List<AgentExecutionLog> logs =
                agentExecutionLogRepository.findAllByUser_IdAndPlan_IdOrderByIdDesc(userId, planId);
        for (AgentExecutionLog log : logs) {
            log.setPlan(null);
        }
        if (!logs.isEmpty()) {
            agentExecutionLogRepository.saveAll(logs);
        }

        tripPlanRepository.delete(plan);
    }

    private TripPlanResponseDTO toResponse(TripPlan plan) {
        TripPlanResponseDTO response = new TripPlanResponseDTO();
        response.setId(plan.getId());
        response.setTripId(plan.getTrip() == null ? null : plan.getTrip().getId());
        response.setNetworkId(plan.getNetworkId());
        response.setFrontAgent(plan.getFrontAgent());
        response.setSummary(plan.getSummary());
        response.setDestinationsJson(plan.getDestinationsJson());
        response.setItineraryJson(plan.getItineraryJson());
        response.setHotelsJson(plan.getHotelsJson());
        response.setBudgetJson(plan.getBudgetJson());
        response.setSavingsJson(plan.getSavingsJson());
        response.setTipsJson(plan.getTipsJson());
        response.setRawOutput(plan.getRawOutput());
        response.setLiveHotelVerified(plan.isLiveHotelVerified());
        response.setCreatedAt(plan.getCreatedAt());
        response.setUpdatedAt(plan.getUpdatedAt());
        return response;
    }
}
