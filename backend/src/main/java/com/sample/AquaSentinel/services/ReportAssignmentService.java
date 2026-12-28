
package com.sample.AquaSentinel.services;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.sample.AquaSentinel.DTO.Request.AssignReportRequest;
import com.sample.AquaSentinel.DTO.Request.UpdateReportStatusRequest;
import com.sample.AquaSentinel.DTO.Response.LeakReportResponse;
import com.sample.AquaSentinel.DTO.Response.ReportAssignmentResponse;
import com.sample.AquaSentinel.Enums.ReportStatus;
import com.sample.AquaSentinel.Enums.Role;
import com.sample.AquaSentinel.models.LeakReport;
import com.sample.AquaSentinel.models.ReportAssignment;
import com.sample.AquaSentinel.models.User;
import com.sample.AquaSentinel.repo.LeakReportRepo;
import com.sample.AquaSentinel.repo.ReportAssignmentRepo;
import com.sample.AquaSentinel.repo.UserRepo;

@Service
public class ReportAssignmentService {

    private final ReportAssignmentRepo assignmentRepo;
    private final LeakReportRepo leakReportRepo;
    private final UserRepo userRepo;
    private final FileStorageService fileStorageService;
    private final VerificationService verificationService;

    public ReportAssignmentService(
            ReportAssignmentRepo assignmentRepo,
            LeakReportRepo leakReportRepo,
            UserRepo userRepo,
            FileStorageService fileStorageService,
            VerificationService verificationService) {

        this.assignmentRepo = assignmentRepo;
        this.leakReportRepo = leakReportRepo;
        this.userRepo = userRepo;
        this.fileStorageService = fileStorageService;
        this.verificationService = verificationService;
    }

    @Transactional
    public ReportAssignmentResponse assignReport(
            Long reportId, AssignReportRequest request) {

        LeakReport report = leakReportRepo.findById(reportId)
                .orElseThrow(() ->
                        new RuntimeException("Leak report not found"));

        User technician = userRepo.findByEmail(
                request.getTechnicianEmail())
                .orElseThrow(() ->
                        new RuntimeException("Technician not found"));

        if (technician.getRole() != Role.TECHNICIAN) {
            throw new RuntimeException(
                    "Selected user is not a technician");
        }

        ReportAssignment assignment =
                assignmentRepo.findByReportId(reportId)
                        .orElse(new ReportAssignment());

        assignment.setReport(report);
        assignment.setTechnician(technician);

        ReportAssignment savedAssignment =
                assignmentRepo.save(assignment);

        return convertToResponse(savedAssignment);
    }

    @Transactional(readOnly = true)
    public List<ReportAssignmentResponse> getMyAssignments(
            String email) {

        User technician = userRepo.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("Technician not found"));

        if (technician.getRole() != Role.TECHNICIAN) {
            throw new RuntimeException("User is not a technician");
        }

        return assignmentRepo.findByTechnician(technician)
                .stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public LeakReportResponse updateAssignedReportStatus(
            Long reportId,
            UpdateReportStatusRequest request,
            String email) {

        User technician = userRepo.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("Technician not found"));

        if (technician.getRole() != Role.TECHNICIAN) {
            throw new RuntimeException("User is not a technician");
        }

        ReportAssignment assignment =
                assignmentRepo.findByReportId(reportId)
                        .orElseThrow(() ->
                                new RuntimeException("Report is not assigned"));

        if (!assignment.getTechnician().getId()
                .equals(technician.getId())) {
            throw new RuntimeException(
                    "This report is not assigned to you");
        }

        if (request.getStatus() != ReportStatus.IN_PROGRESS) {
            throw new RuntimeException(
                    "Technicians can only change status to IN_PROGRESS");
        }

        LeakReport report = assignment.getReport();
        report.setStatus(ReportStatus.IN_PROGRESS);

        LeakReport updatedReport = leakReportRepo.save(report);

        return convertToLeakReportResponse(updatedReport);
    }

    @Transactional
    public LeakReportResponse uploadCompletionPhoto(
            Long reportId,
            MultipartFile photo,
            String email) {

        User technician = userRepo.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("Technician not found"));

        if (technician.getRole() != Role.TECHNICIAN) {
            throw new RuntimeException("User is not a technician");
        }

        ReportAssignment assignment =
                assignmentRepo.findByReportId(reportId)
                        .orElseThrow(() ->
                                new RuntimeException("Report is not assigned"));

        if (!assignment.getTechnician().getId()
                .equals(technician.getId())) {
            throw new RuntimeException(
                    "This report is not assigned to you");
        }

        LeakReport report = assignment.getReport();

        if (report.getStatus() != ReportStatus.IN_PROGRESS) {
            throw new RuntimeException(
                    "Report must be IN_PROGRESS before uploading completion photo");
        }

        String photoPath = fileStorageService.storeImage(photo);

        report.setCompletionImagePath(photoPath);
        report.setCompletedAt(LocalDateTime.now());

        boolean verified =
                verificationService.verifyCompletion(report);

        if (verified) {
            report.setStatus(ReportStatus.AUTO_VERIFIED);
        } else {
            report.setStatus(ReportStatus.MANUAL_REVIEW);
        }

        LeakReport updatedReport = leakReportRepo.save(report);

        return convertToLeakReportResponse(updatedReport);
    }

    private LeakReportResponse convertToLeakReportResponse(
            LeakReport report) {

        return new LeakReportResponse(
                report.getId(),
                report.getTitle(),
                report.getDescription(),
                report.getLocation(),
                report.getLatitude(),
                report.getLongitude(),
                report.getImagePath(),
                report.getCompletionImagePath(),
                report.getStatus().name(),
                report.getReportedAt(),
                report.getCompletedAt(),
                report.getReporter().getName()
        );
    }

    private ReportAssignmentResponse convertToResponse(
            ReportAssignment assignment) {

        return new ReportAssignmentResponse(
                assignment.getId(),
                assignment.getReport().getId(),
                assignment.getReport().getTitle(),
                assignment.getTechnician().getName(),
                assignment.getTechnician().getEmail(),
                assignment.getAssignedAt()
        );
    }
}
