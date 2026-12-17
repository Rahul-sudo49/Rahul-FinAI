package com.finai.dto;

import com.finai.entity.TransactionType;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public record CreateTransactionRequest(
    @NotBlank @Size(max = 120) String title,
    @NotBlank @Size(max = 40) String category,
    @NotNull @DecimalMin(value = "0.01") @Digits(integer = 12, fraction = 2) BigDecimal amount,
    @NotNull TransactionType type,
    @NotNull LocalDate date
) {}
