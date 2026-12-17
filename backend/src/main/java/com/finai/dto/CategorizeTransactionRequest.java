package com.finai.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CategorizeTransactionRequest(
    @NotBlank @Size(max = 40) String category,
    boolean rememberMerchant
) {}
