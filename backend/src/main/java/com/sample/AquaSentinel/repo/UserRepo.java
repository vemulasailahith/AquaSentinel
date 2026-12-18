package com.sample.AquaSentinel.repo;


import org.springframework.data.jpa.repository.JpaRepository;

import com.sample.AquaSentinel.models.User;

import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import com.sample.AquaSentinel.Enums.Role;

public interface UserRepo extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    Page<User> findByRole(Role role, Pageable pageable);

    List<User> findByRole(Role role);
}
