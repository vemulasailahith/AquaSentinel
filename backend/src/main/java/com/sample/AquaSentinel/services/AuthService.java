
package com.sample.AquaSentinel.services;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import com.sample.AquaSentinel.DTO.Request.RegisterRequest;
import com.sample.AquaSentinel.DTO.Request.VerifyOtpRequest;
import com.sample.AquaSentinel.DTO.Request.LoginRequest;
import com.sample.AquaSentinel.DTO.Respose.LoginResponse;
import com.sample.AquaSentinel.Enums.Role;
import com.sample.AquaSentinel.Security.JwtService;
import com.sample.AquaSentinel.models.EmailVerification;
import com.sample.AquaSentinel.models.User;
import com.sample.AquaSentinel.repo.EmailVerificationRepo;
import com.sample.AquaSentinel.repo.UserRepo;

@Service
public class AuthService {

    private final UserRepo userRepo;
    private final EmailVerificationRepo verificationRepo;
    private final OtpService otpService;
    private final JwtService jwtService;

    private final BCryptPasswordEncoder passwordEncoder =
            new BCryptPasswordEncoder();

    public AuthService(UserRepo userRepo,
                       EmailVerificationRepo verificationRepo,
                       OtpService otpService,
                       JwtService jwtService) {

        this.userRepo = userRepo;
        this.verificationRepo = verificationRepo;
        this.otpService = otpService;
        this.jwtService = jwtService;
    }

    // Register user and send OTP
    public String register(RegisterRequest request) {

        if (userRepo.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email is already registered");
        }

        String passwordHash =
                passwordEncoder.encode(request.getPassword());

        otpService.generateAndSendOtp(
                request.getName(),
                request.getEmail(),
                passwordHash
        );

        return "OTP sent successfully to your email";
    }

    // Verify OTP and complete registration
    public String verifyOtp(VerifyOtpRequest request) {

        EmailVerification verification =
                otpService.verifyOtp(
                        request.getEmail(),
                        request.getOtp()
                );

        if (verification == null) {
            throw new RuntimeException("Invalid or expired OTP");
        }

        if (userRepo.existsByEmail(verification.getEmail())) {
            throw new RuntimeException("Email is already registered");
        }

        User user = new User();

        user.setName(verification.getName());
        user.setEmail(verification.getEmail());
        user.setPasswordHash(verification.getPasswordHash());
        user.setRole(Role.REPORTER);

        userRepo.save(user);

        verificationRepo.delete(verification);

        return "Registration completed successfully";
    }

    public LoginResponse login(LoginRequest request) {
        User user = userRepo.findByEmail(request.getEmail())
                .orElseThrow(() -> new UnauthorizedException(
                        "Invalid email or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid email or password");
        }

        return new LoginResponse(
                jwtService.generateToken(user),
                "Login successful",
                user.getRole().name());
    }
}
