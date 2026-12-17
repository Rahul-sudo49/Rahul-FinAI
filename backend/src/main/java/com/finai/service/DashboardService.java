package com.finai.service;

import com.finai.entity.Transaction;
import com.finai.entity.TransactionType;
import com.finai.repository.TransactionRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.*;

@Service
public class DashboardService {
    private final TransactionRepository repo;
    private final BudgetService budgets;

    public DashboardService(TransactionRepository repo, BudgetService budgets) {
        this.repo = repo;
        this.budgets = budgets;
    }

    public Map<String, Object> summary(Long uid) {
        List<Transaction> all = repo.findAllByUserIdOrderByDateDescIdDesc(uid);
        YearMonth now = YearMonth.now();
        YearMonth previous = now.minusMonths(1);

        BigDecimal income = total(all, TransactionType.INCOME, null);
        BigDecimal expenses = total(all, TransactionType.EXPENSE, null);
        BigDecimal monthIncome = total(all, TransactionType.INCOME, now);
        BigDecimal monthExpenses = total(all, TransactionType.EXPENSE, now);
        BigDecimal previousExpenses = total(all, TransactionType.EXPENSE, previous);
        BigDecimal monthSavings = monthIncome.subtract(monthExpenses);
        Double savingsRate = monthIncome.signum() > 0
                ? monthSavings.multiply(BigDecimal.valueOf(100)).divide(monthIncome, 1, RoundingMode.HALF_UP).doubleValue()
                : null;

        List<Map<String, Object>> trend = new ArrayList<>();
        for (int i = 5; i >= 0; i--) {
            YearMonth ym = now.minusMonths(i);
            Map<String, Object> point = new LinkedHashMap<>();
            point.put("month", ym.toString());
            point.put("label", ym.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH));
            point.put("income", total(all, TransactionType.INCOME, ym));
            point.put("expenses", total(all, TransactionType.EXPENSE, ym));
            trend.add(point);
        }

        Map<String, BigDecimal> byCategory = new HashMap<>();
        for (Transaction t : all) {
            if (t.getType() == TransactionType.EXPENSE && YearMonth.from(t.getDate()).equals(now)) {
                byCategory.merge(t.getCategory(), t.getAmount(), BigDecimal::add);
            }
        }
        List<Map<String, Object>> categories = byCategory.entrySet().stream()
                .sorted(Map.Entry.<String, BigDecimal>comparingByValue().reversed())
                .map(e -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("name", e.getKey());
                    m.put("value", e.getValue());
                    return m;
                })
                .toList();

        Map<String, Object> month = new LinkedHashMap<>();
        month.put("label", now.getMonth().getDisplayName(TextStyle.FULL, Locale.ENGLISH) + " " + now.getYear());
        month.put("income", monthIncome);
        month.put("expenses", monthExpenses);
        month.put("savings", monthSavings);
        month.put("savingsRate", savingsRate);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("income", income);
        out.put("expenses", expenses);
        out.put("balance", income.subtract(expenses));
        out.put("count", all.size());
        out.put("month", month);
        out.put("previousMonthExpenses", previousExpenses);
        out.put("monthly", trend);
        out.put("categories", categories);
        out.put("insights", insights(uid, all.size(), monthExpenses, previousExpenses, savingsRate, categories, monthIncome));
        return out;
    }

    private List<Map<String, String>> insights(Long uid, int count, BigDecimal monthExpenses, BigDecimal previousExpenses,
                                               Double savingsRate, List<Map<String, Object>> categories, BigDecimal monthIncome) {
        List<Map<String, String>> list = new ArrayList<>();
        if (count == 0) {
            list.add(insight("info", "Get started", "Add your first transaction to unlock spending insights, budgets and trends."));
            return list;
        }
        for (BudgetService.BudgetView b : budgets.list(uid, YearMonth.now())) {
            if (b.percent() >= 100) {
                list.add(insight("danger", b.category() + " budget exceeded",
                        "You have spent " + inr(b.spent()) + " against a limit of " + inr(b.monthlyLimit()) + " this month."));
            } else if (b.percent() >= 80) {
                list.add(insight("warning", b.category() + " budget almost used",
                        Math.round(b.percent()) + "% used — " + inr(b.remaining()) + " left for the month."));
            }
        }
        if (previousExpenses.signum() > 0 && monthExpenses.signum() > 0) {
            double change = monthExpenses.subtract(previousExpenses).multiply(BigDecimal.valueOf(100))
                    .divide(previousExpenses, 0, RoundingMode.HALF_UP).doubleValue();
            if (change >= 10) {
                list.add(insight("warning", "Spending is up " + Math.round(change) + "%",
                        "You have spent " + inr(monthExpenses) + " so far versus " + inr(previousExpenses) + " last month."));
            } else if (change <= -10) {
                list.add(insight("success", "Spending is down " + Math.round(-change) + "%",
                        "Nice work — you are spending less than last month so far."));
            }
        }
        if (!categories.isEmpty()) {
            Map<String, Object> top = categories.get(0);
            list.add(insight("info", "Top category: " + top.get("name"),
                    inr((BigDecimal) top.get("value")) + " spent on " + top.get("name") + " this month."));
        }
        if (savingsRate != null) {
            if (savingsRate >= 20) {
                list.add(insight("success", "Healthy savings rate", "You are saving " + Math.round(savingsRate) + "% of this month's income."));
            } else if (savingsRate < 10) {
                list.add(insight("warning", "Low savings rate",
                        savingsRate < 0 ? "You have spent more than you earned this month."
                                : "Only " + Math.round(savingsRate) + "% of this month's income is being saved. Many people aim for 20%."));
            }
        } else if (monthIncome.signum() == 0 && monthExpenses.signum() > 0) {
            list.add(insight("info", "No income recorded this month", "Add income to see your savings rate."));
        }
        return list;
    }

    private static Map<String, String> insight(String type, String title, String text) {
        Map<String, String> m = new LinkedHashMap<>();
        m.put("type", type);
        m.put("title", title);
        m.put("text", text);
        return m;
    }

    private static String inr(BigDecimal value) {
        return "₹" + String.format(Locale.ENGLISH, "%,.0f", value);
    }

    private static BigDecimal total(List<Transaction> list, TransactionType type, YearMonth month) {
        return list.stream()
                .filter(t -> t.getType() == type)
                .filter(t -> month == null || YearMonth.from(t.getDate()).equals(month))
                .map(Transaction::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
