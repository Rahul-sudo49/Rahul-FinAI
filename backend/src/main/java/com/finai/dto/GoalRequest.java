package com.finai.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public record GoalRequest(
    @NotBlank @Size(max = 80) String name,
    @NotNull @DecimalMin("1") @Digits(integer = 12, fraction = 2) BigDecimal targetAmount,
    @DecimalMin("0") @Digits(integer = 12, fraction = 2) BigDecimal savedAmount,
    LocalDate targetDate
) {}
