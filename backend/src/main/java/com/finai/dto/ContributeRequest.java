package com.finai.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

/** Positive amounts add to a goal; negative amounts withdraw from it. */
public record ContributeRequest(
    @NotNull @Digits(integer = 12, fraction = 2) BigDecimal amount
) {}
