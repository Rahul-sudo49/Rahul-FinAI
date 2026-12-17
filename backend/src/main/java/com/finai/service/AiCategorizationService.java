package com.finai.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import java.util.Map;
import java.util.Set;

@Service
public class AiCategorizationService {
    private static final Set<String> ALLOWED = Set.of(
        "Food", "Groceries", "Shopping", "Housing", "Transport", "Healthcare",
        "Entertainment", "Bills", "Education", "Travel", "Other", "Unclassified"
    );

    private final boolean enabled;
    private final String apiKey;
    private final String model;
    private final RestClient client;
    private final ObjectMapper mapper = new ObjectMapper();

    public AiCategorizationService(
            @Value("${finai.categorization.ai-enabled:false}") boolean enabled,
            @Value("${openai.api-key:}") String apiKey,
            @Value("${openai.model:gpt-4.1-mini}") String model) {
        this.enabled = enabled;
        this.apiKey = apiKey;
        this.model = model;
        this.client = RestClient.builder().baseUrl("https://api.openai.com/v1").build();
    }

    public String classifyMerchant(String merchantName) {
        if (!enabled || apiKey == null || apiKey.isBlank() || merchantName == null || merchantName.isBlank()) return null;
        try {
            String instructions = "Classify this merchant into exactly one category from this list: Food, Groceries, Shopping, Housing, Transport, Healthcare, Entertainment, Bills, Education, Travel, Other, Unclassified. "
                + "Return only JSON with one string field named category. If the merchant is ambiguous, choose Unclassified. Do not infer a purchase purpose beyond what the merchant name supports.";
            JsonNode response = client.post().uri("/responses")
                .contentType(MediaType.APPLICATION_JSON)
                .header("Authorization", "Bearer " + apiKey)
                .body(Map.of("model", model, "instructions", instructions, "input", "Merchant: " + merchantName))
                .retrieve().body(JsonNode.class);

            StringBuilder output = new StringBuilder();
            JsonNode items = response == null ? null : response.path("output");
            if (items != null && items.isArray()) {
                for (JsonNode item : items) {
                    for (JsonNode content : item.path("content")) {
                        if ("output_text".equals(content.path("type").asText())) output.append(content.path("text").asText());
                    }
                }
            }
            JsonNode parsed = mapper.readTree(output.toString());
            String category = parsed.path("category").asText("Unclassified");
            return ALLOWED.contains(category) ? category : "Unclassified";
        } catch (Exception ignored) {
            // AI is only a fallback. A provider failure must never block importing bank transactions.
            return null;
        }
    }
}
