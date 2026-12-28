package com.smarttravelplanner.service;

import java.math.BigDecimal;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

import com.smarttravelplanner.dto.BudgetSummaryDTO;
import com.smarttravelplanner.dto.ExpenseRequestDTO;
import com.smarttravelplanner.dto.ExpenseResponseDTO;
import com.smarttravelplanner.entity.ExpenseCategory;
import com.smarttravelplanner.entity.Trip;
import com.smarttravelplanner.entity.TripExpense;
import com.smarttravelplanner.exception.ResourceNotFoundException;
import com.smarttravelplanner.repository.TripExpenseRepository;
import com.smarttravelplanner.repository.TripRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TripExpenseService {

    private final TripRepository tripRepository;
    private final TripExpenseRepository expenseRepository;

    public TripExpenseService(
            TripRepository tripRepository,
            TripExpenseRepository expenseRepository) {
        this.tripRepository = tripRepository;
        this.expenseRepository = expenseRepository;
    }

    @Transactional
    public ExpenseResponseDTO addExpense(Long tripId, Long userId, ExpenseRequestDTO request) {
        Trip trip = ownedTrip(tripId, userId);
        TripExpense expense = new TripExpense();
        expense.setTrip(trip);
        expense.setCategory(request.getCategory());
        expense.setDescription(request.getDescription().trim());
        expense.setAmount(request.getAmount());
        return toResponse(expenseRepository.save(expense));
    }

    @Transactional(readOnly = true)
    public List<ExpenseResponseDTO> getExpenses(Long tripId, Long userId) {
        ownedTrip(tripId, userId);
        return expenseRepository.findByTripIdOrderByCreatedAtDesc(tripId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public BudgetSummaryDTO getSummary(Long tripId, Long userId) {
        Trip trip = ownedTrip(tripId, userId);
        List<TripExpense> expenses = expenseRepository.findByTripIdOrderByCreatedAtDesc(tripId);
        Map<ExpenseCategory, BigDecimal> totals = new EnumMap<>(ExpenseCategory.class);
        for (ExpenseCategory category : ExpenseCategory.values()) totals.put(category, BigDecimal.ZERO);

        BigDecimal spent = BigDecimal.ZERO;
        for (TripExpense expense : expenses) {
            spent = spent.add(expense.getAmount());
            totals.put(expense.getCategory(),
                    totals.get(expense.getCategory()).add(expense.getAmount()));
        }
        BigDecimal budget = trip.getBudget() == null
                ? BigDecimal.ZERO
                : BigDecimal.valueOf(trip.getBudget());
        Map<String, BigDecimal> categoryMap = new java.util.LinkedHashMap<>();
        totals.forEach((category, amount) -> categoryMap.put(category.name(), amount));
        return new BudgetSummaryDTO(budget, spent, budget.subtract(spent), categoryMap);
    }

    @Transactional
    public void deleteExpense(Long tripId, Long expenseId, Long userId) {
        ownedTrip(tripId, userId);
        TripExpense expense = expenseRepository.findById(expenseId).orElseThrow(() ->
                new ResourceNotFoundException("Expense not found."));
        if (!expense.getTrip().getId().equals(tripId)) {
            throw new ResourceNotFoundException("Expense not found.");
        }
        expenseRepository.delete(expense);
    }

    private Trip ownedTrip(Long tripId, Long userId) {
        return tripRepository.findByIdAndUser_Id(tripId, userId).orElseThrow(() ->
                new ResourceNotFoundException("Trip not found."));
    }

    private ExpenseResponseDTO toResponse(TripExpense expense) {
        ExpenseResponseDTO response = new ExpenseResponseDTO();
        response.setId(expense.getId());
        response.setCategory(expense.getCategory());
        response.setDescription(expense.getDescription());
        response.setAmount(expense.getAmount());
        response.setCreatedAt(expense.getCreatedAt());
        return response;
    }
}
