
package com.sample.AquaSentinel.services;

import java.security.SecureRandom;
import java.time.LocalDateTime;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import com.sample.AquaSentinel.models.EmailVerification;
import com.sample.AquaSentinel.repo.EmailVerificationRepo;

@Service
public class OtpService {

    private final EmailVerificationRepo verificationRepo;
    private final EmailService emailService;

    private final BCryptPasswordEncoder passwordEncoder =
            new BCryptPasswordEncoder();

    private final SecureRandom random = new SecureRandom();

    public OtpService(EmailVerificationRepo verificationRepo,
                      EmailService emailService) {

        this.verificationRepo = verificationRepo;
        this.emailService = emailService;
    }

    // Generate OTP and store registration details
    public void generateAndSendOtp(String name, String email,
                                   String passwordHash) {

        String otp = String.format("%06d",
                random.nextInt(1000000));

        String hashedOtp = passwordEncoder.encode(otp);

        EmailVerification verification =
                verificationRepo.findByEmail(email)
                        .orElse(new EmailVerification());

        verification.setName(name);
        verification.setEmail(email);
        verification.setPasswordHash(passwordHash);
        verification.setOtp(hashedOtp);

        verification.setExpiryTime(
                LocalDateTime.now().plusMinutes(5));

        verificationRepo.save(verification);

        emailService.sendOtp(email, otp);
    }

    // Verify OTP and return verification details
    public EmailVerification verifyOtp(String email, String otp) {

        EmailVerification verification =
                verificationRepo.findByEmail(email).orElse(null);

        if (verification == null) {
            return null;
        }

        // Check OTP expiry
        if (verification.getExpiryTime()
                .isBefore(LocalDateTime.now())) {

            verificationRepo.delete(verification);
            return null;
        }

        // Compare entered OTP with hashed OTP
        boolean valid = passwordEncoder.matches(
                otp, verification.getOtp());

        if (!valid) {
            return null;
        }

        // Return verification details to AuthService
        return verification;
    }
}
