
package com.sample.AquaSentinel.services;

import java.security.SecureRandom;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.AquaSentinel.DTO.Request.CreateTechnicianRequest;
import com.sample.AquaSentinel.Enums.Role;
import com.sample.AquaSentinel.models.User;
import com.sample.AquaSentinel.repo.UserRepo;

@Service
public class TechnicianService {

    private final UserRepo userRepo;
    private final OtpService otpService;
    private final PasswordEncoder passwordEncoder;

    private final SecureRandom random = new SecureRandom();

    public TechnicianService(
            UserRepo userRepo,
            OtpService otpService,
            PasswordEncoder passwordEncoder) {

        this.userRepo = userRepo;
        this.otpService = otpService;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public String createTechnician(CreateTechnicianRequest request) {

        if (userRepo.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email is already registered");
        }

        String temporaryPassword =
                Long.toString(random.nextLong());

        String passwordHash =
                passwordEncoder.encode(temporaryPassword);

        User technician = new User();
        technician.setName(request.getName());
        technician.setEmail(request.getEmail());
        technician.setPassword(passwordHash);
        technician.setRole(Role.TECHNICIAN);
        technician.setVerified(true);

        userRepo.save(technician);

        otpService.generateAndSendOtp(
                request.getName(),
                request.getEmail(),
                passwordHash
        );

        return "Technician account created. OTP sent to email.";
    }
}
