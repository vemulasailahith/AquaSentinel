package com.sample.AquaSentinel.repo;


import org.springframework.data.jpa.repository.JpaRepository;

import com.sample.AquaSentinel.models.User;

import java.util.Optional;

public interface UserRepo extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);
}
