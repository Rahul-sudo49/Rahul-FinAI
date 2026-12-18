package com.finai.repository;
import com.finai.entity.User; import org.springframework.data.jpa.repository.JpaRepository; import java.util.Optional;
public interface UserRepository extends JpaRepository<User,Long>{ Optional<User> findByMobileNumber(String mobile); boolean existsByMobileNumber(String mobile); boolean existsByEmail(String email); java.util.List<User> findAllByOrderByCreatedAtDesc(); }
