package com.smarttravelplanner.controller;

import java.util.List;

import com.smarttravelplanner.dto.BudgetSummaryDTO;
import com.smarttravelplanner.dto.ExpenseRequestDTO;
import com.smarttravelplanner.dto.ExpenseResponseDTO;
import com.smarttravelplanner.security.TravelUserPrincipal;
import com.smarttravelplanner.service.TripExpenseService;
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
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/trips/{tripId}/expenses")
public class TripExpenseController {

    private final TripExpenseService expenseService;

    public TripExpenseController(TripExpenseService expenseService) {
        this.expenseService = expenseService;
    }

    @GetMapping
    public ResponseEntity<List<ExpenseResponseDTO>> getExpenses(
            @PathVariable Long tripId,
            @AuthenticationPrincipal TravelUserPrincipal principal) {
        return ResponseEntity.ok(expenseService.getExpenses(tripId, principal.getUserId()));
    }

    @GetMapping("/summary")
    public ResponseEntity<BudgetSummaryDTO> getSummary(
            @PathVariable Long tripId,
            @AuthenticationPrincipal TravelUserPrincipal principal) {
        return ResponseEntity.ok(expenseService.getSummary(tripId, principal.getUserId()));
    }

    @PostMapping
    public ResponseEntity<ExpenseResponseDTO> addExpense(
            @PathVariable Long tripId,
            @Valid @RequestBody ExpenseRequestDTO request,
            @AuthenticationPrincipal TravelUserPrincipal principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(expenseService.addExpense(tripId, principal.getUserId(), request));
    }

    @DeleteMapping("/{expenseId}")
    public ResponseEntity<Void> deleteExpense(
            @PathVariable Long tripId,
            @PathVariable Long expenseId,
            @AuthenticationPrincipal TravelUserPrincipal principal) {
        expenseService.deleteExpense(tripId, expenseId, principal.getUserId());
        return ResponseEntity.noContent().build();
    }
}
