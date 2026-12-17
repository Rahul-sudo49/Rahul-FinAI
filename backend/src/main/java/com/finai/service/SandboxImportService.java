package com.finai.service;

import com.finai.entity.*;
import com.finai.integration.BankTransactionData;
import com.finai.integration.BankTransactionProvider;
import com.finai.repository.BankAccountRepository;
import com.finai.repository.TransactionRepository;
import com.finai.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Map;

@Service
public class SandboxImportService {
    private final BankAccountRepository accounts;
    private final TransactionRepository transactions;
    private final UserRepository users;
    private final TransactionCategorizationService categorizer;
    private final BankTransactionProvider provider;

    public SandboxImportService(BankAccountRepository accounts, TransactionRepository transactions,
                                UserRepository users, TransactionCategorizationService categorizer,
                                BankTransactionProvider provider) {
        this.accounts = accounts;
        this.transactions = transactions;
        this.users = users;
        this.categorizer = categorizer;
        this.provider = provider;
    }

    @Transactional
    public Map<String, Object> importSampleTransactions(Long bankAccountId, Long userId) {
        BankAccount account = accounts.findByIdAndUserId(bankAccountId, userId)
            .orElseThrow(() -> new IllegalArgumentException("Bank account not found."));
        if (!"CONNECTED".equals(account.getStatus())) throw new IllegalArgumentException("Reconnect this bank account before importing.");
        if (!provider.providerCode().equals(account.getProvider())) throw new IllegalArgumentException("Sandbox imports are only available for demo bank accounts.");

        User user = users.findById(userId).orElseThrow(() -> new IllegalArgumentException("Account not found."));
        List<BankTransactionData> samples = provider.fetchTransactions(account);
        int imported = 0;
        int skipped = 0;
        int unclassified = 0;

        for (BankTransactionData sample : samples) {
            String externalId = provider.providerCode() + "-" + bankAccountId + "-" + sample.externalId();
            if (transactions.existsByUserIdAndExternalTransactionId(userId, externalId)) {
                skipped++;
                continue;
            }

            TransactionCategorizationService.Result classification =
                categorizer.classify(userId, sample.merchantName(), sample.description(), sample.type());

            Transaction transaction = new Transaction(
                sample.merchantName(), classification.category(), sample.amount(), sample.type(), sample.date()
            );
            transaction.setUser(user);
            transaction.setBankAccount(account);
            transaction.setSource("SANDBOX");
            transaction.setExternalTransactionId(externalId);
            transaction.setMerchantName(sample.merchantName());
            transaction.setDescription(sample.description());
            transaction.setCategorySource(classification.source());
            transactions.save(transaction);

            imported++;
            if ("Unclassified".equals(classification.category())) unclassified++;
        }

        return Map.of(
            "bankAccountId", bankAccountId,
            "bankName", account.getBankName(),
            "imported", imported,
            "skippedDuplicates", skipped,
            "unclassified", unclassified,
            "message", imported == 0 ? "No new transactions. This sandbox dataset was already imported." : "Sandbox transactions imported successfully."
        );
    }
}
