package com.smarttravelplanner.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

/**
 * Auditable record of a browser agent-network execution run associated with
 * an authenticated user. Sensitive values (API keys, bearer tokens) are
 * redacted before persistence.
 */
@Entity
@Table(name = "agent_execution_log")
public class AgentExecutionLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "trip_id")
    private Trip trip;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "plan_id")
    private TripPlan plan;

    @Column(nullable = false, length = 80)
    private String runId;

    @Column(nullable = false, length = 64)
    private String networkId;

    @Column(nullable = false, length = 64)
    private String frontAgent;

    @Column(nullable = false, length = 32)
    private String status;

    @Column(nullable = false)
    private boolean peerExecution;

    @Column(length = 500)
    private String promptSummary;

    @Column(nullable = false)
    private int agentCalls;

    @Column(nullable = false)
    private int toolCalls;

    @Column(nullable = false)
    private int delegations;

    @Column(nullable = false)
    private int peerCalls;

    @Column(nullable = false)
    private int llmCalls;

    @Column(nullable = false)
    private long durationMs;

    @Column(length = 1000)
    private String errorMessage;

    @Column(columnDefinition = "LONGTEXT")
    private String eventsJson;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    public AgentExecutionLog() {
    }

    @PrePersist
    void onCreate() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
    }

    public Long getId() {
        return id;
    }

    public AppUser getUser() {
        return user;
    }

    public void setUser(AppUser user) {
        this.user = user;
    }

    public Trip getTrip() {
        return trip;
    }

    public void setTrip(Trip trip) {
        this.trip = trip;
    }

    public TripPlan getPlan() {
        return plan;
    }

    public void setPlan(TripPlan plan) {
        this.plan = plan;
    }

    public String getRunId() {
        return runId;
    }

    public void setRunId(String runId) {
        this.runId = runId;
    }

    public String getNetworkId() {
        return networkId;
    }

    public void setNetworkId(String networkId) {
        this.networkId = networkId;
    }

    public String getFrontAgent() {
        return frontAgent;
    }

    public void setFrontAgent(String frontAgent) {
        this.frontAgent = frontAgent;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public boolean isPeerExecution() {
        return peerExecution;
    }

    public void setPeerExecution(boolean peerExecution) {
        this.peerExecution = peerExecution;
    }

    public String getPromptSummary() {
        return promptSummary;
    }

    public void setPromptSummary(String promptSummary) {
        this.promptSummary = promptSummary;
    }

    public int getAgentCalls() {
        return agentCalls;
    }

    public void setAgentCalls(int agentCalls) {
        this.agentCalls = agentCalls;
    }

    public int getToolCalls() {
        return toolCalls;
    }

    public void setToolCalls(int toolCalls) {
        this.toolCalls = toolCalls;
    }

    public int getDelegations() {
        return delegations;
    }

    public void setDelegations(int delegations) {
        this.delegations = delegations;
    }

    public int getPeerCalls() {
        return peerCalls;
    }

    public void setPeerCalls(int peerCalls) {
        this.peerCalls = peerCalls;
    }

    public int getLlmCalls() {
        return llmCalls;
    }

    public void setLlmCalls(int llmCalls) {
        this.llmCalls = llmCalls;
    }

    public long getDurationMs() {
        return durationMs;
    }

    public void setDurationMs(long durationMs) {
        this.durationMs = durationMs;
    }

    public String getErrorMessage() {
        return errorMessage;
    }

    public void setErrorMessage(String errorMessage) {
        this.errorMessage = errorMessage;
    }

    public String getEventsJson() {
        return eventsJson;
    }

    public void setEventsJson(String eventsJson) {
        this.eventsJson = eventsJson;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
