package com.sample.AquaSentinel.repo;


import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sample.AquaSentinel.models.EmailVerification;


public interface EmailVerificationRepo
        extends JpaRepository<EmailVerification, Long> {

    Optional<EmailVerification> findByEmail(String email);

    void deleteByEmail(String email);
}
