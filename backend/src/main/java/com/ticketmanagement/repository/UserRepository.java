package com.ticketmanagement.repository;

import com.ticketmanagement.entity.Role;
import com.ticketmanagement.entity.User;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository
        extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    boolean existsByRole(Role role);

    List<User> findByRoleOrderByNameAsc(Role role);

    List<User> findAllByOrderByNameAsc();

    long countByRole(Role role);

    long countByRoleAndRemediationApprovalEnabledTrue(
            Role role
    );
}