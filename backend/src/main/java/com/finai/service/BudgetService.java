package com.finai.service;

import com.finai.dto.BudgetRequest;
import com.finai.entity.Budget;
import com.finai.entity.Transaction;
import com.finai.entity.TransactionType;
import com.finai.repository.BudgetRepository;
import com.finai.repository.TransactionRepository;
import com.finai.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.YearMonth;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class BudgetService {
    public record BudgetView(Long id, String category, BigDecimal monthlyLimit, BigDecimal spent,
                             BigDecimal remaining, double percent) {}

    private final BudgetRepository budgets;
    private final TransactionRepository transactions;
    private final UserRepository users;

    public BudgetService(BudgetRepository budgets, TransactionRepository transactions, UserRepository users) {
        this.budgets = budgets;
        this.transactions = transactions;
        this.users = users;
    }

    public List<BudgetView> list(Long uid, YearMonth month) {
        Map<String, BigDecimal> spentByCategory = new HashMap<>();
        for (Transaction t : transactions.findAllByUserIdAndDateBetweenOrderByDateDescIdDesc(
                uid, month.atDay(1), month.atEndOfMonth())) {
            if (t.getType() == TransactionType.EXPENSE) {
                spentByCategory.merge(t.getCategory().toLowerCase(), t.getAmount(), BigDecimal::add);
            }
        }
        return budgets.findAllByUserIdOrderByCategoryAsc(uid).stream()
                .map(b -> view(b, spentByCategory.getOrDefault(b.getCategory().toLowerCase(), BigDecimal.ZERO)))
                .toList();
    }

    @Transactional
    public BudgetView upsert(Long uid, BudgetRequest r) {
        String category = r.category().trim();
        Budget budget = budgets.findByUserIdAndCategoryIgnoreCase(uid, category).orElse(null);
        if (budget == null) {
            var user = users.findById(uid).orElseThrow(() -> new IllegalArgumentException("Account not found."));
            budget = new Budget(user, category, r.monthlyLimit());
        } else {
            budget.setMonthlyLimit(r.monthlyLimit());
        }
        final Budget saved = budgets.save(budget);
        return list(uid, YearMonth.now()).stream()
                .filter(v -> v.id().equals(saved.getId()))
                .findFirst()
                .orElse(view(saved, BigDecimal.ZERO));
    }

    @Transactional
    public void delete(Long id, Long uid) {
        Budget b = budgets.findByIdAndUserId(id, uid)
                .orElseThrow(() -> new IllegalArgumentException("Budget not found."));
        budgets.delete(b);
    }

    private BudgetView view(Budget b, BigDecimal spent) {
        BigDecimal limit = b.getMonthlyLimit();
        BigDecimal remaining = limit.subtract(spent).max(BigDecimal.ZERO);
        double percent = limit.signum() == 0 ? 0
                : spent.multiply(BigDecimal.valueOf(100)).divide(limit, 1, RoundingMode.HALF_UP).doubleValue();
        return new BudgetView(b.getId(), b.getCategory(), limit, spent, remaining, percent);
    }
}
