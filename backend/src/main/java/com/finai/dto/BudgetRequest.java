package com.finai.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record BudgetRequest(
    @NotBlank @Size(max = 40) String category,
    @NotNull @DecimalMin("1") @Digits(integer = 12, fraction = 2) BigDecimal monthlyLimit
) {}
