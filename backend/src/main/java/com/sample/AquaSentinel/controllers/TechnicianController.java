
package com.sample.AquaSentinel.controllers;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.sample.AquaSentinel.DTO.Request.CreateTechnicianRequest;
import com.sample.AquaSentinel.DTO.Request.UpdateReportStatusRequest;
import com.sample.AquaSentinel.DTO.Response.LeakReportResponse;
import com.sample.AquaSentinel.DTO.Response.ReportAssignmentResponse;
import com.sample.AquaSentinel.services.TechnicianService;
import com.sample.AquaSentinel.services.ReportAssignmentService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/technicians")
public class TechnicianController {

    private final TechnicianService technicianService;
    private final ReportAssignmentService assignmentService;

    public TechnicianController(
            TechnicianService technicianService,
            ReportAssignmentService assignmentService) {

        this.technicianService = technicianService;
        this.assignmentService = assignmentService;
    }

    @PostMapping
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<String> createTechnician(
            @Valid @RequestBody CreateTechnicianRequest request) {

        return ResponseEntity.ok(
                technicianService.createTechnician(request)
        );
    }

    @GetMapping("/my-assignments")
    @PreAuthorize("hasRole('TECHNICIAN')")
    public ResponseEntity<List<ReportAssignmentResponse>> getMyAssignments(
            Authentication authentication) {

        return ResponseEntity.ok(
                assignmentService.getMyAssignments(
                        authentication.getName()
                )
        );
    }

    @PutMapping("/reports/{reportId}/status")
    @PreAuthorize("hasRole('TECHNICIAN')")
    public ResponseEntity<LeakReportResponse> updateAssignedReportStatus(
            @PathVariable Long reportId,
            @Valid @RequestBody UpdateReportStatusRequest request,
            Authentication authentication) {

        return ResponseEntity.ok(
                assignmentService.updateAssignedReportStatus(
                        reportId,
                        request,
                        authentication.getName()
                )
        );
    }

    @PostMapping(
            value = "/reports/{reportId}/completion-photo",
            consumes = "multipart/form-data"
    )
    @PreAuthorize("hasRole('TECHNICIAN')")
    public ResponseEntity<LeakReportResponse> uploadCompletionPhoto(
            @PathVariable Long reportId,
            @RequestParam("photo") MultipartFile photo,
            Authentication authentication) {

        return ResponseEntity.ok(
                assignmentService.uploadCompletionPhoto(
                        reportId,
                        photo,
                        authentication.getName()
                )
        );
    }
}
