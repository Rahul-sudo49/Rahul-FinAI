package com.finai.integration;

import com.finai.entity.BankAccount;
import java.util.List;

/**
 * Provider boundary for importing bank transactions.
 * A production Account Aggregator adapter can implement this contract after provider onboarding and UAT.
 */
public interface BankTransactionProvider {
    String providerCode();
    List<BankTransactionData> fetchTransactions(BankAccount account);
}
