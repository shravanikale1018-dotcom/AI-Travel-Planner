package com.smarttravelplanner.dto;

import java.math.BigDecimal;

import com.smarttravelplanner.entity.ExpenseCategory;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class ExpenseRequestDTO {

    @NotNull(message = "Expense category is required.")
    private ExpenseCategory category;

    @NotBlank(message = "Expense description is required.")
    @Size(max = 160)
    private String description;

    @NotNull(message = "Expense amount is required.")
    @DecimalMin(value = "0.01", message = "Expense amount must be greater than zero.")
    private BigDecimal amount;

    public ExpenseCategory getCategory() { return category; }
    public void setCategory(ExpenseCategory category) { this.category = category; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
}
