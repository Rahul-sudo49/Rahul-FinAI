package com.finai.service;

import com.finai.dto.CategorizeTransactionRequest;
import com.finai.dto.CreateTransactionRequest;
import com.finai.entity.MerchantCategoryPreference;
import com.finai.entity.Transaction;
import com.finai.entity.User;
import com.finai.repository.MerchantCategoryPreferenceRepository;
import com.finai.repository.TransactionRepository;
import com.finai.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Set;

@Service
public class TransactionService {
    private static final Set<String> ALLOWED_CATEGORIES = Set.of(
        "Food", "Groceries", "Shopping", "Housing", "Transport", "Healthcare",
        "Entertainment", "Bills", "Education", "Travel", "Other", "Salary",
        "Freelance", "Investments", "Gift", "Income", "Unclassified"
    );

    private final TransactionRepository repo;
    private final UserRepository users;
    private final MerchantCategoryPreferenceRepository preferences;

    public TransactionService(TransactionRepository repo, UserRepository users,
                              MerchantCategoryPreferenceRepository preferences) {
        this.repo = repo;
        this.users = users;
        this.preferences = preferences;
    }

    public List<Transaction> findAll(Long uid) {
        return repo.findAllByUserIdOrderByDateDescIdDesc(uid);
    }

    @Transactional
    public Transaction create(CreateTransactionRequest r, Long uid) {
        User u = users.findById(uid).orElseThrow(() -> new IllegalArgumentException("Account not found."));
        Transaction t = new Transaction(r.title().trim(), r.category().trim(), r.amount(), r.type(), r.date());
        t.setUser(u);
        return repo.save(t);
    }

    @Transactional
    public Transaction update(Long id, CreateTransactionRequest r, Long uid) {
        Transaction t = repo.findByIdAndUserId(id, uid)
                .orElseThrow(() -> new IllegalArgumentException("Transaction not found."));
        if (t.getSource() != null && !"MANUAL".equals(t.getSource())) {
            throw new IllegalArgumentException("Imported transactions cannot be edited here. Change their category or add a separate manual adjustment.");
        }
        t.setTitle(r.title().trim());
        t.setCategory(r.category().trim());
        t.setAmount(r.amount());
        t.setType(r.type());
        t.setDate(r.date());
        return repo.save(t);
    }

    @Transactional
    public Transaction categorize(Long id, CategorizeTransactionRequest request, Long uid) {
        String category = request.category().trim();
        if (!ALLOWED_CATEGORIES.contains(category)) throw new IllegalArgumentException("Choose a supported transaction category.");
        Transaction t = repo.findByIdAndUserId(id, uid)
                .orElseThrow(() -> new IllegalArgumentException("Transaction not found."));
        t.setCategory(category);
        t.setCategorySource("USER");

        if (request.rememberMerchant() && t.getMerchantName() != null && !t.getMerchantName().isBlank()
                && !t.getMerchantName().equalsIgnoreCase("Unknown UPI merchant")) {
            User user = users.findById(uid).orElseThrow(() -> new IllegalArgumentException("Account not found."));
            String key = TransactionCategorizationService.merchantKey(t.getMerchantName());
            if (!key.isBlank()) {
                MerchantCategoryPreference preference = preferences.findByUserIdAndMerchantKey(uid, key)
                    .orElseGet(() -> new MerchantCategoryPreference(user, key, t.getMerchantName(), category));
                preference.setCategory(category);
                preferences.save(preference);
            }
        }
        return repo.save(t);
    }

    @Transactional
    public void delete(Long id, Long uid) {
        Transaction t = repo.findByIdAndUserId(id, uid)
                .orElseThrow(() -> new IllegalArgumentException("Transaction not found."));
        repo.delete(t);
    }

    public String exportCsv(Long uid) {
        StringBuilder sb = new StringBuilder("Date,Type,Category,Title,Amount (INR),Source,Merchant\n");
        for (Transaction t : findAll(uid)) {
            sb.append(t.getDate()).append(',')
              .append(t.getType()).append(',')
              .append(cell(t.getCategory())).append(',')
              .append(cell(t.getTitle())).append(',')
              .append(t.getAmount().toPlainString()).append(',')
              .append(cell(t.getSource())).append(',')
              .append(cell(t.getMerchantName())).append('\n');
        }
        return sb.toString();
    }

    private static String cell(String value) {
        String v = value == null ? "" : value.replace("\r", " ").replace("\n", " ");
        if (!v.isEmpty() && "=+-@\t".indexOf(v.charAt(0)) >= 0) v = "'" + v;
        return "\"" + v.replace("\"", "\"\"") + "\"";
    }
}
