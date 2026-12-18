
package com.sample.AquaSentinel.services;

import java.util.Locale;
import java.nio.charset.StandardCharsets;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.validation.annotation.Validated;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.transaction.annotation.Transactional;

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
@Validated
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
    @Transactional
    public String register(@NotNull @Valid RegisterRequest request) {

        if (request.getPassword().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new BadRequestException("Password must contain at most 72 UTF-8 bytes");
        }
        String email = normalizeEmail(request.getEmail());
        if (userRepo.existsByEmail(email)) {
            throw new ConflictException("Email is already registered");
        }

        String passwordHash =
                passwordEncoder.encode(request.getPassword());

        otpService.generateAndSendOtp(
                request.getName().trim(),
                email,
                passwordHash
        );

        return "OTP sent successfully to your email";
    }

    // Verify OTP and complete registration
    @Transactional
    public String verifyOtp(@NotNull @Valid VerifyOtpRequest request) {

        EmailVerification verification =
                otpService.verifyOtp(
                        normalizeEmail(request.getEmail()),
                        request.getOtp()
                );

        if (verification == null) {
            throw new BadRequestException("Invalid or expired OTP");
        }

        if (userRepo.existsByEmail(verification.getEmail())) {
            throw new ConflictException("Email is already registered");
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

    public LoginResponse login(@NotNull @Valid LoginRequest request) {
        if (request.getPassword().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new UnauthorizedException("Invalid email or password");
        }
        User user = userRepo.findByEmail(normalizeEmail(request.getEmail()))
                .orElseThrow(() -> new UnauthorizedException(
                        "Invalid email or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid email or password");
        }

        if (request.getRole() != null && !request.getRole().isBlank()) {
            Role expectedRole = Role.valueOf(
                    WorkflowRules.value(request.getRole(), Role.class, "Login category"));
            if (user.getRole() != expectedRole) {
                throw new ForbiddenOperationException(
                        "This account belongs to the "
                                + user.getRole().name().toLowerCase(Locale.ROOT)
                                + " portal. Please switch to the matching login section.");
            }
        }

        return new LoginResponse(
                jwtService.generateToken(user),
                "Login successful",
                user.getRole().name());
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
