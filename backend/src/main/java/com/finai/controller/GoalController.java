package com.finai.controller;

import com.finai.dto.ContributeRequest;
import com.finai.dto.GoalRequest;
import com.finai.entity.SavingsGoal;
import com.finai.service.GoalService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/goals")
public class GoalController {
    private final GoalService service;

    public GoalController(GoalService service) { this.service = service; }

    private Long uid(Authentication a) { return Long.valueOf(a.getName()); }

    @GetMapping
    public List<SavingsGoal> list(Authentication a) { return service.list(uid(a)); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SavingsGoal create(@Valid @RequestBody GoalRequest r, Authentication a) { return service.create(uid(a), r); }

    @PutMapping("/{id}")
    public SavingsGoal update(@PathVariable Long id, @Valid @RequestBody GoalRequest r, Authentication a) {
        return service.update(id, uid(a), r);
    }

    @PostMapping("/{id}/contribute")
    public SavingsGoal contribute(@PathVariable Long id, @Valid @RequestBody ContributeRequest r, Authentication a) {
        return service.contribute(id, uid(a), r);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, Authentication a) { service.delete(id, uid(a)); }
}
