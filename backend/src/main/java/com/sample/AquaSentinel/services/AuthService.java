
package com.sample.AquaSentinel.services;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import com.sample.AquaSentinel.DTO.Request.RegisterRequest;
import com.sample.AquaSentinel.DTO.Request.VerifyOtpRequest;
import com.sample.AquaSentinel.DTO.Response.LoginResponse;
import com.sample.AquaSentinel.DTO.Request.LoginRequest;
import com.sample.AquaSentinel.Enums.Role;
import com.sample.AquaSentinel.Security.JwtService;
import com.sample.AquaSentinel.models.EmailVerification;
import com.sample.AquaSentinel.models.User;
import com.sample.AquaSentinel.repo.EmailVerificationRepo;
import com.sample.AquaSentinel.repo.UserRepo;
import com.sample.AquaSentinel.DTO.Request.ForgotPasswordRequest;
import com.sample.AquaSentinel.DTO.Request.ResetPasswordRequest;
import com.sample.AquaSentinel.Exceptions.EmailAlreadyRegisteredException;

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

    public String register(RegisterRequest request) {

        if (userRepo.existsByEmail(request.getEmail())) {
            throw new EmailAlreadyRegisteredException(
                    "Email is already registered");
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
            throw new EmailAlreadyRegisteredException(
                    "Email is already registered");
        }

        User user = new User();

        user.setName(verification.getName());
        user.setEmail(verification.getEmail());
        user.setPassword(verification.getPasswordHash());
        user.setRole(Role.REPORTER);
        user.setVerified(true);

        userRepo.save(user);

        verificationRepo.delete(verification);

        return "Registration completed successfully";
    }

    public LoginResponse login(LoginRequest request) {

        User user = userRepo.findByEmail(request.getEmail())
                .orElseThrow(() ->
                        new RuntimeException("Invalid email or password"));

        boolean passwordMatches = passwordEncoder.matches(
                request.getPassword(),
                user.getPassword()
        );

        if (!passwordMatches) {
            throw new RuntimeException("Invalid email or password");
        }

        if (!user.isVerified()) {
            throw new RuntimeException("Please verify your email first");
        }

        String token = jwtService.generateToken(user);

        return new LoginResponse(
                token,
                "Login successful",
                user.getRole().name()
        );
    }

    public String forgotPassword(ForgotPasswordRequest request) {

        User user = userRepo.findByEmail(request.getEmail())
                .orElseThrow(() ->
                        new RuntimeException("Email is not registered"));

        if (!user.isVerified()) {
            throw new RuntimeException("Please verify your email first");
        }

        otpService.generateAndSendOtp(
                user.getName(),
                user.getEmail(),
                user.getPassword()
        );

        return "Password reset OTP sent successfully to your email";
    }

    public String resetPassword(ResetPasswordRequest request) {

        EmailVerification verification =
                otpService.verifyOtp(request.getEmail(), request.getOtp());

        if (verification == null) {
            throw new RuntimeException("Invalid or expired OTP");
        }

        User user = userRepo.findByEmail(request.getEmail())
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        String newPasswordHash =
                passwordEncoder.encode(request.getNewPassword());

        user.setPassword(newPasswordHash);
        userRepo.save(user);

        verificationRepo.delete(verification);

        return "Password reset successfully";
    }
}
