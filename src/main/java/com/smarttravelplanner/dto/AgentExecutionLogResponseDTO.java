package com.smarttravelplanner.dto;

import java.time.Instant;

public class AgentExecutionLogResponseDTO {

    private Long id;
    private Long tripId;
    private Long planId;
    private String runId;
    private String networkId;
    private String frontAgent;
    private String status;
    private boolean peerExecution;
    private String promptSummary;
    private int agentCalls;
    private int toolCalls;
    private int delegations;
    private int peerCalls;
    private int llmCalls;
    private long durationMs;
    private String errorMessage;
    private String eventsJson;
    private Instant createdAt;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getTripId() {
        return tripId;
    }

    public void setTripId(Long tripId) {
        this.tripId = tripId;
    }

    public Long getPlanId() {
        return planId;
    }

    public void setPlanId(Long planId) {
        this.planId = planId;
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

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
