package com.smarttravelplanner.repository;

import java.util.List;
import java.util.Optional;

import com.smarttravelplanner.entity.AgentExecutionLog;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AgentExecutionLogRepository extends JpaRepository<AgentExecutionLog, Long> {
    List<AgentExecutionLog> findTop50ByUser_IdOrderByIdDesc(Long userId);

    List<AgentExecutionLog> findAllByUser_IdAndTrip_IdOrderByIdDesc(Long userId, Long tripId);

    List<AgentExecutionLog> findAllByUser_IdAndPlan_IdOrderByIdDesc(Long userId, Long planId);

    List<AgentExecutionLog> findAllByUser_IdAndRunIdOrderByIdDesc(Long userId, String runId);

    Optional<AgentExecutionLog> findByIdAndUser_Id(Long id, Long userId);
}
