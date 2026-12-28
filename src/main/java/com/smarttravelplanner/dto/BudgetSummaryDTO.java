package com.smarttravelplanner.dto;

import java.math.BigDecimal;
import java.util.Map;

public class BudgetSummaryDTO {
    private BigDecimal budget;
    private BigDecimal spent;
    private BigDecimal remaining;
    private Map<String, BigDecimal> byCategory;

    public BudgetSummaryDTO(
            BigDecimal budget,
            BigDecimal spent,
            BigDecimal remaining,
            Map<String, BigDecimal> byCategory) {
        this.budget = budget;
        this.spent = spent;
        this.remaining = remaining;
        this.byCategory = byCategory;
    }

    public BigDecimal getBudget() { return budget; }
    public BigDecimal getSpent() { return spent; }
    public BigDecimal getRemaining() { return remaining; }
    public Map<String, BigDecimal> getByCategory() { return byCategory; }
}
