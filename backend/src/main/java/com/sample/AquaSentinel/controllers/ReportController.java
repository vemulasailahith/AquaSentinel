package com.sample.AquaSentinel.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sample.AquaSentinel.DTO.Response.PerformanceResponse;
import com.sample.AquaSentinel.Enums.Role;
import com.sample.AquaSentinel.models.User;
import com.sample.AquaSentinel.services.CurrentUserService;
import com.sample.AquaSentinel.services.PerformanceService;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final PerformanceService performanceService;
    private final CurrentUserService currentUserService;

    public ReportController(PerformanceService performanceService,
                            CurrentUserService currentUserService) {
        this.performanceService = performanceService;
        this.currentUserService = currentUserService;
    }

    @GetMapping("/service-performance")
    public ResponseEntity<PerformanceResponse> servicePerformance(
            Authentication authentication) {
        User coordinator = currentUserService.requireUser(authentication);
        currentUserService.requireRole(coordinator, Role.COORDINATOR);
        return ResponseEntity.ok(performanceService.getServicePerformance());
    }
}
