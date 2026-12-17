package com.finai.controller;

import com.finai.dto.BudgetRequest;
import com.finai.service.BudgetService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.YearMonth;
import java.util.List;

@RestController
@RequestMapping("/api/budgets")
public class BudgetController {
    private final BudgetService service;

    public BudgetController(BudgetService service) { this.service = service; }

    private Long uid(Authentication a) { return Long.valueOf(a.getName()); }

    /** Budgets with spending for the current month, or for ?month=yyyy-MM. */
    @GetMapping
    public List<BudgetService.BudgetView> list(@RequestParam(required = false) String month, Authentication a) {
        YearMonth ym;
        try {
            ym = month == null || month.isBlank() ? YearMonth.now() : YearMonth.parse(month);
        } catch (Exception ex) {
            throw new IllegalArgumentException("Month must look like 2026-12.");
        }
        return service.list(uid(a), ym);
    }

    /** Creates the budget for a category or updates its limit. */
    @PutMapping
    public BudgetService.BudgetView upsert(@Valid @RequestBody BudgetRequest r, Authentication a) {
        return service.upsert(uid(a), r);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, Authentication a) { service.delete(id, uid(a)); }
}
