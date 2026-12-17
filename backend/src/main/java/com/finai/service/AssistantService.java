package com.finai.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.finai.entity.SavingsGoal;
import com.finai.entity.Transaction;
import com.finai.entity.TransactionType;
import com.finai.repository.TransactionRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class AssistantService {
    private final TransactionRepository repository;
    private final BudgetService budgets;
    private final GoalService goals;
    private final RestClient restClient;
    private final String apiKey;
    private final String model;

    public AssistantService(TransactionRepository repository, BudgetService budgets, GoalService goals,
                            @Value("${openai.api-key:}") String apiKey,
                            @Value("${openai.model:gpt-4.1-mini}") String model) {
        this.repository = repository;
        this.budgets = budgets;
        this.goals = goals;
        this.apiKey = apiKey;
        this.model = model;
        this.restClient = RestClient.builder().baseUrl("https://api.openai.com/v1").build();
    }

    public String reply(String message, Long userId) {
        List<Transaction> transactions = repository.findTop100ByUserIdOrderByDateDescIdDesc(userId);
        List<BudgetService.BudgetView> budgetViews = budgets.list(userId, YearMonth.now());
        List<SavingsGoal> goalList = goals.list(userId);

        if (apiKey == null || apiKey.isBlank()) {
            return localReply(message, transactions, budgetViews, goalList);
        }

        BigDecimal income = sum(transactions, TransactionType.INCOME);
        BigDecimal expenses = sum(transactions, TransactionType.EXPENSE);
        String txContext = transactions.stream()
                .map(t -> String.format("date=%s | type=%s | category=%s | amount=INR %s | description=%s",
                        t.getDate(), t.getType(), t.getCategory(), t.getAmount().toPlainString(), safe(t.getTitle())))
                .collect(Collectors.joining("\n"));
        if (txContext.isBlank()) txContext = "No transactions have been recorded yet.";
        String budgetContext = budgetViews.isEmpty() ? "No budgets set." : budgetViews.stream()
                .map(b -> String.format("%s: spent INR %s of INR %s this month", b.category(), b.spent().toPlainString(), b.monthlyLimit().toPlainString()))
                .collect(Collectors.joining("\n"));
        String goalContext = goalList.isEmpty() ? "No savings goals set." : goalList.stream()
                .map(g -> String.format("%s: saved INR %s of INR %s%s", safe(g.getName()), g.getSavedAmount().toPlainString(),
                        g.getTargetAmount().toPlainString(), g.getTargetDate() == null ? "" : " by " + g.getTargetDate()))
                .collect(Collectors.joining("\n"));

        String instructions = "You are FinAI, a helpful personal-finance assistant for users in India. "
                + "Use Indian rupees (₹) and the supplied records only for personal financial facts. "
                + "Be clear, friendly, concise, and explain calculations. If records are missing, say so rather than inventing figures. "
                + "Do not claim the user's bank is connected; these are only records stored in FinAI. "
                + "Do not ask for or accept bank passwords, PINs, CVVs, or OTPs. Do not provide guaranteed returns, "
                + "personalised investment instructions, tax/legal conclusions, or claim to be a regulated financial adviser. "
                + "For investment, lending, tax or high-stakes decisions, give general educational information and suggest a qualified professional. "
                + "Recorded totals across the supplied transactions: income ₹" + income.toPlainString()
                + ", expenses ₹" + expenses.toPlainString() + ", net ₹" + income.subtract(expenses).toPlainString() + ".\n"
                + "Monthly budgets:\n" + budgetContext + "\nSavings goals:\n" + goalContext
                + "\nRecent stored transactions (up to 100):\n" + txContext;

        try {
            JsonNode response = restClient.post()
                    .uri("/responses")
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("Authorization", "Bearer " + apiKey)
                    .body(Map.of("model", model, "instructions", instructions, "input", message))
                    .retrieve()
                    .body(JsonNode.class);
            String text = extractOutput(response);
            return text == null || text.isBlank() ? "I couldn't generate a response just now. Please try again." : text;
        } catch (Exception ex) {
            // Keep provider details and secrets out of the user-facing response.
            return "I couldn't reach the AI service, so here is what I can tell from your records:\n\n"
                    + localReply(message, transactions, budgetViews, goalList);
        }
    }

    /** Rule-based answers computed from the user's own data, used when no OpenAI key is configured. */
    private String localReply(String message, List<Transaction> all, List<BudgetService.BudgetView> budgetViews, List<SavingsGoal> goalList) {
        String q = message.toLowerCase(Locale.ENGLISH);
        YearMonth now = YearMonth.now();
        List<Transaction> month = all.stream().filter(t -> YearMonth.from(t.getDate()).equals(now)).toList();
        BigDecimal mIncome = sum(month, TransactionType.INCOME);
        BigDecimal mExpenses = sum(month, TransactionType.EXPENSE);
        String note = "\n\n(Tip: add an OPENAI_API_KEY on the backend for open-ended answers. Not financial advice.)";

        if (all.isEmpty()) {
            return "You have no transactions yet. Add a few from the Transactions page and I can summarise your spending, budgets and goals." + note;
        }
        if (q.contains("budget")) {
            if (budgetViews.isEmpty()) return "You haven't set any budgets yet. Open Budgets and set a monthly limit for the categories you spend most on." + note;
            return "Budget status for this month:\n" + budgetViews.stream()
                    .map(b -> "• " + b.category() + ": " + inr(b.spent()) + " of " + inr(b.monthlyLimit()) + " (" + Math.round(b.percent()) + "%)")
                    .collect(Collectors.joining("\n")) + note;
        }
        if (q.contains("goal") || q.contains("saving")) {
            if (goalList.isEmpty()) return "You have no savings goals yet. Create one in Goals and track your progress there." + note;
            return "Your savings goals:\n" + goalList.stream()
                    .map(g -> "• " + g.getName() + ": " + inr(g.getSavedAmount()) + " of " + inr(g.getTargetAmount()))
                    .collect(Collectors.joining("\n")) + note;
        }
        if (q.contains("income") || q.contains("earn")) {
            return "This month you have recorded " + inr(mIncome) + " of income. Across your recent records the total is "
                    + inr(sum(all, TransactionType.INCOME)) + "." + note;
        }
        if (q.contains("category") || q.contains("most") || q.contains("top")) {
            var top = month.stream().filter(t -> t.getType() == TransactionType.EXPENSE)
                    .collect(Collectors.groupingBy(Transaction::getCategory,
                            Collectors.reducing(BigDecimal.ZERO, Transaction::getAmount, BigDecimal::add)))
                    .entrySet().stream().sorted(Map.Entry.<String, BigDecimal>comparingByValue().reversed()).limit(3).toList();
            if (top.isEmpty()) return "No expenses recorded this month yet." + note;
            return "Your top spending categories this month:\n" + top.stream()
                    .map(e -> "• " + e.getKey() + ": " + inr(e.getValue())).collect(Collectors.joining("\n")) + note;
        }
        BigDecimal net = mIncome.subtract(mExpenses);
        return "Here is your month so far:\n• Income: " + inr(mIncome) + "\n• Expenses: " + inr(mExpenses)
                + "\n• Net: " + (net.signum() < 0 ? "-" : "") + inr(net.abs())
                + "\n\nAsk me about your budgets, goals, income or top spending categories." + note;
    }

    private static String inr(BigDecimal v) { return "₹" + String.format(Locale.ENGLISH, "%,.0f", v); }

    private BigDecimal sum(List<Transaction> list, TransactionType type) {
        return list.stream().filter(t -> t.getType() == type).map(Transaction::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private String extractOutput(JsonNode response) {
        if (response == null) return null;
        JsonNode output = response.path("output");
        if (!output.isArray()) return null;
        StringBuilder text = new StringBuilder();
        for (JsonNode item : output) {
            if (!"message".equals(item.path("type").asText())) continue;
            for (JsonNode content : item.path("content")) {
                if ("output_text".equals(content.path("type").asText())) {
                    if (!text.isEmpty()) text.append("\n");
                    text.append(content.path("text").asText());
                }
            }
        }
        return text.toString();
    }

    private String safe(String value) { return value == null ? "" : value.replaceAll("[\r\n]", " "); }
}
