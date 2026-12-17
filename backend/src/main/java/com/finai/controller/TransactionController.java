package com.finai.controller;

import com.finai.dto.CategorizeTransactionRequest;
import com.finai.dto.CreateTransactionRequest;
import com.finai.entity.Transaction;
import com.finai.service.TransactionService;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api/transactions")
public class TransactionController {
    private final TransactionService service;

    public TransactionController(TransactionService service) { this.service = service; }
    private Long uid(Authentication authentication) { return Long.valueOf(authentication.getName()); }

    @GetMapping
    public List<Transaction> all(Authentication authentication) { return service.findAll(uid(authentication)); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Transaction create(@Valid @RequestBody CreateTransactionRequest request, Authentication authentication) {
        return service.create(request, uid(authentication));
    }

    @PutMapping("/{id}")
    public Transaction update(@PathVariable Long id, @Valid @RequestBody CreateTransactionRequest request, Authentication authentication) {
        return service.update(id, request, uid(authentication));
    }

    @PatchMapping("/{id}/category")
    public Transaction categorize(@PathVariable Long id,
                                  @Valid @RequestBody CategorizeTransactionRequest request,
                                  Authentication authentication) {
        return service.categorize(id, request, uid(authentication));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, Authentication authentication) { service.delete(id, uid(authentication)); }

    @GetMapping("/export")
    public ResponseEntity<byte[]> export(Authentication authentication) {
        byte[] body = service.exportCsv(uid(authentication)).getBytes(StandardCharsets.UTF_8);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"finai-transactions.csv\"")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(body);
    }
}
