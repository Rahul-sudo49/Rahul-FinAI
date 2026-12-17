package com.finai.integration;

import com.finai.entity.BankAccount;
import com.finai.entity.TransactionType;
import org.springframework.stereotype.Component;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Component
public class SandboxBankTransactionProvider implements BankTransactionProvider {
    @Override
    public String providerCode() { return "LOCAL_DEMO"; }

    @Override
    public List<BankTransactionData> fetchTransactions(BankAccount account) {
        LocalDate today = LocalDate.now();
        return List.of(
            new BankTransactionData("SWIGGY-001", "Swiggy", "UPI payment to SWIGGY", new BigDecimal("450.00"), TransactionType.EXPENSE, today.minusDays(1)),
            new BankTransactionData("SRI-LAKSHMI-001", "Sri Lakshmi Stores", "UPI/P2A/SRILAKSHMISTORES", new BigDecimal("750.00"), TransactionType.EXPENSE, today.minusDays(2)),
            new BankTransactionData("UBER-001", "Uber India", "UPI payment UBER INDIA", new BigDecimal("320.00"), TransactionType.EXPENSE, today.minusDays(3)),
            new BankTransactionData("AMAZON-001", "Amazon", "Card purchase AMAZON", new BigDecimal("1299.00"), TransactionType.EXPENSE, today.minusDays(4)),
            new BankTransactionData("BESCOM-001", "BESCOM", "Electricity bill payment", new BigDecimal("1100.00"), TransactionType.EXPENSE, today.minusDays(5)),
            new BankTransactionData("SALARY-001", "Salary Credit", "Monthly salary credit", new BigDecimal("35000.00"), TransactionType.INCOME, today.minusDays(6)),
            new BankTransactionData("LOCAL-UPI-001", "Unknown UPI merchant", "UPI/P2A/9876543210/RAHUL", new BigDecimal("500.00"), TransactionType.EXPENSE, today.minusDays(7)),
            new BankTransactionData("BIGBASKET-001", "BigBasket", "UPI payment BIGBASKET", new BigDecimal("890.00"), TransactionType.EXPENSE, today.minusDays(8))
        );
    }
}
