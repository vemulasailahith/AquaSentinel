
package com.sample.AquaSentinel.controllers;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.sample.AquaSentinel.DTO.Request.LeakReportRequest;
import com.sample.AquaSentinel.DTO.Request.ManualReviewRequest;
import com.sample.AquaSentinel.DTO.Request.UpdateReportStatusRequest;
import com.sample.AquaSentinel.DTO.Request.AssignReportRequest;
import com.sample.AquaSentinel.DTO.Response.LeakReportResponse;
import com.sample.AquaSentinel.DTO.Response.ReportAssignmentResponse;
import com.sample.AquaSentinel.services.LeakReportService;
import com.sample.AquaSentinel.services.ReportAssignmentService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/reports")
public class LeakReportController {

    private final LeakReportService leakReportService;
    private final ReportAssignmentService assignmentService;

    public LeakReportController(
            LeakReportService leakReportService,
            ReportAssignmentService assignmentService) {

        this.leakReportService = leakReportService;
        this.assignmentService = assignmentService;
    }

    @PostMapping
    @PreAuthorize("hasRole('REPORTER')")
    public ResponseEntity<LeakReportResponse> createReport(
            @Valid @RequestBody LeakReportRequest request,
            Authentication authentication) {

        return ResponseEntity.ok(
                leakReportService.createReport(
                        request, authentication.getName())
        );
    }

    @GetMapping("/my-reports")
    @PreAuthorize("hasRole('REPORTER')")
    public ResponseEntity<List<LeakReportResponse>> getMyReports(
            Authentication authentication) {

        return ResponseEntity.ok(
                leakReportService.getMyReports(
                        authentication.getName())
        );
    }

    @GetMapping
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<List<LeakReportResponse>> getAllReports() {

        return ResponseEntity.ok(
                leakReportService.getAllReports()
        );
    }

    @GetMapping("/manual-review")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<List<LeakReportResponse>> getManualReviewReports() {

        return ResponseEntity.ok(
                leakReportService.getManualReviewReports()
        );
    }

    @PutMapping("/{reportId}/manual-review")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<LeakReportResponse> reviewReport(
            @PathVariable Long reportId,
            @Valid @RequestBody ManualReviewRequest request) {

        return ResponseEntity.ok(
                leakReportService.reviewReport(reportId, request)
        );
    }

    @PutMapping("/{reportId}/status")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<LeakReportResponse> updateReportStatus(
            @PathVariable Long reportId,
            @Valid @RequestBody UpdateReportStatusRequest request) {

        return ResponseEntity.ok(
                leakReportService.updateReportStatus(reportId, request)
        );
    }

    @PostMapping("/{reportId}/assign")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<ReportAssignmentResponse> assignReport(
            @PathVariable Long reportId,
            @Valid @RequestBody AssignReportRequest request) {

        return ResponseEntity.ok(
                assignmentService.assignReport(reportId, request)
        );
    }
}
