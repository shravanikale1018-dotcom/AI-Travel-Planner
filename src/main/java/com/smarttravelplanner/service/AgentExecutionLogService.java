package com.smarttravelplanner.service;

import java.util.List;
import java.util.stream.Collectors;

import com.smarttravelplanner.dto.AgentExecutionLogRequestDTO;
import com.smarttravelplanner.dto.AgentExecutionLogResponseDTO;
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
public class AgentExecutionLogService {

    private final AgentExecutionLogRepository logRepository;
    private final AppUserRepository appUserRepository;
    private final TripRepository tripRepository;
    private final TripPlanRepository tripPlanRepository;

    public AgentExecutionLogService(
            AgentExecutionLogRepository logRepository,
            AppUserRepository appUserRepository,
            TripRepository tripRepository,
            TripPlanRepository tripPlanRepository) {
        this.logRepository = logRepository;
        this.appUserRepository = appUserRepository;
        this.tripRepository = tripRepository;
        this.tripPlanRepository = tripPlanRepository;
    }

    @Transactional
    public AgentExecutionLogResponseDTO createLog(AgentExecutionLogRequestDTO request, Long userId) {
        AppUser user = appUserRepository.findById(userId)
                .orElseThrow(() -> new IllegalStateException("Authenticated user no longer exists."));

        Trip linkedTrip = null;
        if (request.getTripId() != null) {
            linkedTrip = tripRepository.findByIdAndUser_Id(request.getTripId(), userId)
                    .orElseThrow(() -> new ResourceNotFoundException("Linked trip not found."));
        }

        TripPlan linkedPlan = null;
        if (request.getPlanId() != null) {
            linkedPlan = tripPlanRepository.findByIdAndUser_Id(request.getPlanId(), userId)
                    .orElseThrow(() -> new ResourceNotFoundException("Linked travel plan not found."));
        }

        AgentExecutionLog log = new AgentExecutionLog();
        log.setUser(user);
        log.setTrip(linkedTrip);
        log.setPlan(linkedPlan);
        log.setRunId(request.getRunId().trim());
        log.setNetworkId(request.getNetworkId().trim());
        log.setFrontAgent(request.getFrontAgent().trim());
        log.setStatus(request.getStatus().trim());
        log.setPeerExecution(request.isPeerExecution());
        log.setPromptSummary(SensitiveDataSanitizer.redactAndTruncate(request.getPromptSummary(), 500));
        log.setAgentCalls(request.getAgentCalls());
        log.setToolCalls(request.getToolCalls());
        log.setDelegations(request.getDelegations());
        log.setPeerCalls(request.getPeerCalls());
        log.setLlmCalls(request.getLlmCalls());
        log.setDurationMs(request.getDurationMs());
        log.setErrorMessage(SensitiveDataSanitizer.redactAndTruncate(request.getErrorMessage(), 1000));
        log.setEventsJson(SensitiveDataSanitizer.redact(request.getEventsJson()));

        return toResponse(logRepository.save(log));
    }

    @Transactional(readOnly = true)
    public List<AgentExecutionLogResponseDTO> getLogs(Long userId, Long tripId, String runId) {
        List<AgentExecutionLog> logs;
        if (runId != null && !runId.isBlank()) {
            logs = logRepository.findAllByUser_IdAndRunIdOrderByIdDesc(userId, runId.trim());
        } else if (tripId != null) {
            logs = logRepository.findAllByUser_IdAndTrip_IdOrderByIdDesc(userId, tripId);
        } else {
            logs = logRepository.findTop50ByUser_IdOrderByIdDesc(userId);
        }
        return logs.stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public AgentExecutionLogResponseDTO getLogById(Long id, Long userId) {
        AgentExecutionLog log = logRepository.findByIdAndUser_Id(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Agent execution log not found."));
        return toResponse(log);
    }

    @Transactional
    public void deleteLog(Long id, Long userId) {
        AgentExecutionLog log = logRepository.findByIdAndUser_Id(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Agent execution log not found."));
        logRepository.delete(log);
    }

    private AgentExecutionLogResponseDTO toResponse(AgentExecutionLog log) {
        AgentExecutionLogResponseDTO response = new AgentExecutionLogResponseDTO();
        response.setId(log.getId());
        response.setTripId(log.getTrip() == null ? null : log.getTrip().getId());
        response.setPlanId(log.getPlan() == null ? null : log.getPlan().getId());
        response.setRunId(log.getRunId());
        response.setNetworkId(log.getNetworkId());
        response.setFrontAgent(log.getFrontAgent());
        response.setStatus(log.getStatus());
        response.setPeerExecution(log.isPeerExecution());
        response.setPromptSummary(log.getPromptSummary());
        response.setAgentCalls(log.getAgentCalls());
        response.setToolCalls(log.getToolCalls());
        response.setDelegations(log.getDelegations());
        response.setPeerCalls(log.getPeerCalls());
        response.setLlmCalls(log.getLlmCalls());
        response.setDurationMs(log.getDurationMs());
        response.setErrorMessage(log.getErrorMessage());
        response.setEventsJson(log.getEventsJson());
        response.setCreatedAt(log.getCreatedAt());
        return response;
    }
}
