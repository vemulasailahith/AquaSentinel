package com.sample.AquaSentinel.controllers;


import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;

import com.sample.AquaSentinel.DTO.Request.RegisterRequest;
import com.sample.AquaSentinel.DTO.Request.VerifyOtpRequest;
import com.sample.AquaSentinel.DTO.Request.LoginRequest;
import com.sample.AquaSentinel.DTO.Respose.LoginResponse;
import com.sample.AquaSentinel.services.AuthService;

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
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/login/{role}")
    public ResponseEntity<LoginResponse> loginForRole(
            @PathVariable String role,
            @Valid @RequestBody LoginRequest request) {
        request.setRole(role);
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/logout")
    public ResponseEntity<java.util.Map<String, String>> logout() {
        return ResponseEntity.ok(java.util.Map.of("message", "Signed out successfully"));
    }

    @GetMapping("/test")
    public ResponseEntity<String> test() {
        return ResponseEntity.ok("AuthController is working!");
    }
}

