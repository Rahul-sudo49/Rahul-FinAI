package com.finai.repository;

import com.finai.entity.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {
    List<Transaction> findAllByUserIdOrderByDateDescIdDesc(Long userId);
    Optional<Transaction> findByIdAndUserId(Long id, Long userId);
    List<Transaction> findTop100ByUserIdOrderByDateDescIdDesc(Long userId);
    List<Transaction> findAllByUserIdAndDateBetweenOrderByDateDescIdDesc(Long userId, LocalDate from, LocalDate to);
    boolean existsByUserIdAndExternalTransactionId(Long userId, String externalTransactionId);
}
