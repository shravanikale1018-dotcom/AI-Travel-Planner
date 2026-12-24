package com.smarttravelplanner.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class AgentExecutionLogRequestDTO {

    private Long tripId;

    private Long planId;

    @NotBlank(message = "Run ID is required.")
    @Size(max = 80, message = "Run ID must be 80 characters or fewer.")
    private String runId;

    @NotBlank(message = "Network ID is required.")
    @Size(max = 64, message = "Network ID must be 64 characters or fewer.")
    private String networkId;

    @NotBlank(message = "Front agent name is required.")
    @Size(max = 64, message = "Front agent name must be 64 characters or fewer.")
    private String frontAgent;

    @NotBlank(message = "Execution status is required.")
    @Pattern(regexp = "completed|failed|cancelled", message = "Status must be completed, failed, or cancelled.")
    private String status;

    private boolean peerExecution;

    @Size(max = 500, message = "Prompt summary must be 500 characters or fewer.")
    private String promptSummary;

    @Min(0)
    private int agentCalls;

    @Min(0)
    private int toolCalls;

    @Min(0)
    private int delegations;

    @Min(0)
    private int peerCalls;

    @Min(0)
    private int llmCalls;

    @Min(0)
    private long durationMs;

    @Size(max = 1000, message = "Error message must be 1000 characters or fewer.")
    private String errorMessage;

    @Size(max = 300_000, message = "Events JSON exceeds maximum size.")
    private String eventsJson;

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
}
