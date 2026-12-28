
package com.sample.AquaSentinel.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;

import com.sample.AquaSentinel.DTO.Request.RegisterRequest;
import com.sample.AquaSentinel.DTO.Request.VerifyOtpRequest;
import com.sample.AquaSentinel.DTO.Response.LoginResponse;
import com.sample.AquaSentinel.DTO.Request.LoginRequest;

import com.sample.AquaSentinel.services.AuthService;
import com.sample.AquaSentinel.DTO.Request.ForgotPasswordRequest;
import com.sample.AquaSentinel.DTO.Request.ResetPasswordRequest;
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<String> register(
            @Valid @RequestBody RegisterRequest request) {

        return ResponseEntity.ok(
                authService.register(request));
    }


    @PostMapping("/verify-otp")
    public ResponseEntity<String> verifyOtp(
            @Valid @RequestBody VerifyOtpRequest request) {

        return ResponseEntity.ok(
                authService.verifyOtp(request));
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request) {

        return ResponseEntity.ok(
                authService.login(request));
    }


    @GetMapping("/test")
    public ResponseEntity<String> test() {
        return ResponseEntity.ok(
                "AuthController is working!");
    }

@PostMapping("/forgot-password")
public ResponseEntity<String> forgotPassword(
        @Valid @RequestBody ForgotPasswordRequest request) {

    return ResponseEntity.ok(
            authService.forgotPassword(request)
    );
}

@PostMapping("/reset-password")
public ResponseEntity<String> resetPassword(
        @Valid @RequestBody ResetPasswordRequest request) {

    return ResponseEntity.ok(
            authService.resetPassword(request)
    );
}

}
