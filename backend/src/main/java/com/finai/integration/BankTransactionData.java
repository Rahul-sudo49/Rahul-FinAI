package com.finai.integration;

import com.finai.entity.TransactionType;
import java.math.BigDecimal;
import java.time.LocalDate;

public record BankTransactionData(
    String externalId,
    String merchantName,
    String description,
    BigDecimal amount,
    TransactionType type,
    LocalDate date
) {}
