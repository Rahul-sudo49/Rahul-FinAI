package com.finai.service;

import com.finai.entity.MerchantCategoryPreference;
import com.finai.entity.TransactionType;
import com.finai.repository.MerchantCategoryPreferenceRepository;
import org.springframework.stereotype.Service;
import java.util.Locale;
import java.util.Optional;

@Service
public class TransactionCategorizationService {
    private final MerchantCategoryPreferenceRepository preferences;
    private final AiCategorizationService aiCategorizer;

    public TransactionCategorizationService(MerchantCategoryPreferenceRepository preferences,
                                            AiCategorizationService aiCategorizer) {
        this.preferences = preferences;
        this.aiCategorizer = aiCategorizer;
    }

    public record Result(String category, String source) {}

    public static String merchantKey(String value) {
        if (value == null) return "";
        return value.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "").trim();
    }

    public Result classify(Long userId, String merchantName, String description, TransactionType type) {
        if (type == TransactionType.INCOME) {
            String text = ((merchantName == null ? "" : merchantName) + " " +
                    (description == null ? "" : description)).toLowerCase(Locale.ROOT);
            if (text.contains("salary") || text.contains("payroll")) return new Result("Salary", "RULE");
            if (text.contains("freelance")) return new Result("Freelance", "RULE");
            return new Result("Income", "RULE");
        }

        String key = merchantKey(merchantName);
        if (!key.isBlank()) {
            Optional<MerchantCategoryPreference> saved = preferences.findByUserIdAndMerchantKey(userId, key);
            if (saved.isPresent()) return new Result(saved.get().getCategory(), "USER");
        }

        String text = ((merchantName == null ? "" : merchantName) + " " +
                (description == null ? "" : description)).toLowerCase(Locale.ROOT);

        if (contains(text, "swiggy", "zomato", "restaurant", "cafe", "dominos", "pizza hut")) return new Result("Food", "RULE");
        if (contains(text, "bigbasket", "blinkit", "zepto", "grocery", "kirana")) return new Result("Groceries", "RULE");
        if (contains(text, "amazon", "flipkart", "myntra", "meesho")) return new Result("Shopping", "RULE");
        if (contains(text, "uber", "ola", "rapido", "irctc", "metro", "fuel", "petrol")) return new Result("Transport", "RULE");
        if (contains(text, "bescom", "electricity", "water bill", "broadband", "recharge")) return new Result("Bills", "RULE");
        if (contains(text, "apollo pharmacy", "pharmacy", "hospital", "clinic", "medplus")) return new Result("Healthcare", "RULE");
        if (contains(text, "netflix", "spotify", "prime video", "hotstar")) return new Result("Entertainment", "RULE");
        if (contains(text, "rent", "maintenance")) return new Result("Housing", "RULE");
        if (contains(text, "school", "college", "tuition", "course fee")) return new Result("Education", "RULE");

        String aiCategory = aiCategorizer.classifyMerchant(merchantName);
        if (aiCategory != null && !"Unclassified".equals(aiCategory)) return new Result(aiCategory, "AI");
        return new Result("Unclassified", "UNKNOWN");
    }

    private boolean contains(String text, String... values) {
        for (String value : values) if (text.contains(value)) return true;
        return false;
    }
}
