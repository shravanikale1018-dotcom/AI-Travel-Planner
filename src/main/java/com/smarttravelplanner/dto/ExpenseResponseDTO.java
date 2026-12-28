package com.smarttravelplanner.dto;

import java.math.BigDecimal;
import java.time.Instant;

import com.smarttravelplanner.entity.ExpenseCategory;

public class ExpenseResponseDTO {
    private Long id;
    private ExpenseCategory category;
    private String description;
    private BigDecimal amount;
    private Instant createdAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public ExpenseCategory getCategory() { return category; }
    public void setCategory(ExpenseCategory category) { this.category = category; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
