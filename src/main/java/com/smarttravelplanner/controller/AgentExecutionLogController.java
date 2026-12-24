package com.smarttravelplanner.controller;

import java.util.List;

import com.smarttravelplanner.dto.AgentExecutionLogRequestDTO;
import com.smarttravelplanner.dto.AgentExecutionLogResponseDTO;
import com.smarttravelplanner.security.TravelUserPrincipal;
import com.smarttravelplanner.service.AgentExecutionLogService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/agent-logs")
public class AgentExecutionLogController {

    private final AgentExecutionLogService logService;

    public AgentExecutionLogController(AgentExecutionLogService logService) {
        this.logService = logService;
    }

    @PostMapping
    public ResponseEntity<AgentExecutionLogResponseDTO> createLog(
            @Valid @RequestBody AgentExecutionLogRequestDTO request,
            @AuthenticationPrincipal TravelUserPrincipal principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(logService.createLog(request, principal.getUserId()));
    }

    @GetMapping
    public ResponseEntity<List<AgentExecutionLogResponseDTO>> getLogs(
            @RequestParam(required = false) Long tripId,
            @RequestParam(required = false) String runId,
            @AuthenticationPrincipal TravelUserPrincipal principal) {
        return ResponseEntity.ok(logService.getLogs(principal.getUserId(), tripId, runId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<AgentExecutionLogResponseDTO> getLogById(
            @PathVariable Long id,
            @AuthenticationPrincipal TravelUserPrincipal principal) {
        return ResponseEntity.ok(logService.getLogById(id, principal.getUserId()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteLog(
            @PathVariable Long id,
            @AuthenticationPrincipal TravelUserPrincipal principal) {
        logService.deleteLog(id, principal.getUserId());
        return ResponseEntity.noContent().build();
    }
}
