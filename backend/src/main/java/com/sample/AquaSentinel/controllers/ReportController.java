package com.sample.AquaSentinel.controllers;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.sample.AquaSentinel.DTO.Response.AnalyticsResponse;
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

    @GetMapping("/analytics")
    public ResponseEntity<AnalyticsResponse> analytics(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String status,
            Authentication authentication) {
        User coordinator = currentUserService.requireUser(authentication);
        currentUserService.requireRole(coordinator, Role.COORDINATOR);
        return ResponseEntity.ok(performanceService.getAnalytics(from, to, category, status));
    }

    @GetMapping(value = "/issues/export", produces = "text/csv")
    public ResponseEntity<byte[]> exportIssues(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String area,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String query,
            Authentication authentication) {
        User coordinator = currentUserService.requireUser(authentication);
        currentUserService.requireRole(coordinator, Role.COORDINATOR);
        String effectiveSearch = (search != null && !search.isBlank()) ? search : query;
        String csv = performanceService.exportIssuesCsv(status, area, category, from, to, effectiveSearch);
        String filename = "aquasentinel-reports-" + LocalDate.now() + ".csv";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(csv.getBytes(StandardCharsets.UTF_8));
    }
}
