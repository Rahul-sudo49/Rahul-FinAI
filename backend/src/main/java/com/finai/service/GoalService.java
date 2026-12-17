package com.finai.service;

import com.finai.dto.ContributeRequest;
import com.finai.dto.GoalRequest;
import com.finai.entity.SavingsGoal;
import com.finai.repository.SavingsGoalRepository;
import com.finai.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class GoalService {
    private final SavingsGoalRepository goals;
    private final UserRepository users;

    public GoalService(SavingsGoalRepository goals, UserRepository users) {
        this.goals = goals;
        this.users = users;
    }

    public List<SavingsGoal> list(Long uid) {
        return goals.findAllByUserIdOrderByCreatedAtDesc(uid);
    }

    @Transactional
    public SavingsGoal create(Long uid, GoalRequest r) {
        var user = users.findById(uid).orElseThrow(() -> new IllegalArgumentException("Account not found."));
        BigDecimal saved = r.savedAmount() == null ? BigDecimal.ZERO : r.savedAmount().min(r.targetAmount());
        return goals.save(new SavingsGoal(user, r.name().trim(), r.targetAmount(), saved, r.targetDate()));
    }

    @Transactional
    public SavingsGoal update(Long id, Long uid, GoalRequest r) {
        SavingsGoal g = find(id, uid);
        g.setName(r.name().trim());
        g.setTargetAmount(r.targetAmount());
        g.setTargetDate(r.targetDate());
        if (g.getSavedAmount().compareTo(r.targetAmount()) > 0) g.setSavedAmount(r.targetAmount());
        return goals.save(g);
    }

    @Transactional
    public SavingsGoal contribute(Long id, Long uid, ContributeRequest r) {
        if (r.amount().signum() == 0) throw new IllegalArgumentException("Enter an amount other than zero.");
        SavingsGoal g = find(id, uid);
        BigDecimal next = g.getSavedAmount().add(r.amount());
        if (next.signum() < 0) next = BigDecimal.ZERO;
        if (next.compareTo(g.getTargetAmount()) > 0) next = g.getTargetAmount();
        g.setSavedAmount(next);
        return goals.save(g);
    }

    @Transactional
    public void delete(Long id, Long uid) {
        goals.delete(find(id, uid));
    }

    private SavingsGoal find(Long id, Long uid) {
        return goals.findByIdAndUserId(id, uid).orElseThrow(() -> new IllegalArgumentException("Goal not found."));
    }
}
