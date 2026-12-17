package com.finai.controller;

import com.finai.entity.BankAccount;
import com.finai.service.BankAccountService;
import com.finai.service.SandboxImportService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/bank-accounts")
public class BankAccountController {
    private final BankAccountService service;
    private final SandboxImportService sandboxImport;

    public BankAccountController(BankAccountService service, SandboxImportService sandboxImport) {
        this.service = service;
        this.sandboxImport = sandboxImport;
    }

    private Long uid(Authentication authentication) { return Long.valueOf(authentication.getName()); }

    @GetMapping("/demo-banks")
    public List<Map<String, String>> demoBanks() { return service.availableDemoBanks(); }

    @GetMapping
    public List<BankAccount> accounts(Authentication authentication) {
        return service.findAll(uid(authentication));
    }

    @PostMapping("/sandbox/connect")
    @ResponseStatus(HttpStatus.CREATED)
    public BankAccount connect(@RequestBody Map<String, Object> request, Authentication authentication) {
        String name = request.get("bankName") instanceof String ? (String) request.get("bankName") : null;
        return service.connectDemoBank(name, Boolean.TRUE.equals(request.get("consentAccepted")), uid(authentication));
    }

    @PostMapping("/{id}/sandbox/import")
    public Map<String, Object> importSandbox(@PathVariable Long id, Authentication authentication) {
        return sandboxImport.importSampleTransactions(id, uid(authentication));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void disconnect(@PathVariable Long id, Authentication authentication) {
        service.disconnect(id, uid(authentication));
    }
}
