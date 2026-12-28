
package com.sample.AquaSentinel.services;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.AquaSentinel.DTO.Request.LeakReportRequest;
import com.sample.AquaSentinel.DTO.Request.ManualReviewRequest;
import com.sample.AquaSentinel.DTO.Request.UpdateReportStatusRequest;
import com.sample.AquaSentinel.DTO.Response.LeakReportResponse;
import com.sample.AquaSentinel.Enums.ReportStatus;
import com.sample.AquaSentinel.models.LeakReport;
import com.sample.AquaSentinel.models.User;
import com.sample.AquaSentinel.repo.LeakReportRepo;
import com.sample.AquaSentinel.repo.UserRepo;

@Service
public class LeakReportService {

    private final LeakReportRepo leakReportRepo;
    private final UserRepo userRepo;

    public LeakReportService(LeakReportRepo leakReportRepo,
                             UserRepo userRepo) {
        this.leakReportRepo = leakReportRepo;
        this.userRepo = userRepo;
    }

    public LeakReportResponse createReport(
            LeakReportRequest request, String email) {

        User reporter = userRepo.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        LeakReport report = new LeakReport();
        report.setTitle(request.getTitle());
        report.setDescription(request.getDescription());
        report.setLocation(request.getLocation());
        report.setLatitude(request.getLatitude());
        report.setLongitude(request.getLongitude());
        report.setReporter(reporter);

        return convertToResponse(leakReportRepo.save(report));
    }

    public List<LeakReportResponse> getAllReports() {

        return leakReportRepo.findAll()
                .stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<LeakReportResponse> getMyReports(String email) {

        User reporter = userRepo.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        return leakReportRepo.findByReporter(reporter)
                .stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<LeakReportResponse> getManualReviewReports() {

        return leakReportRepo.findByStatus(ReportStatus.MANUAL_REVIEW)
                .stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public LeakReportResponse reviewReport(
            Long reportId, ManualReviewRequest request) {

        LeakReport report = leakReportRepo.findById(reportId)
                .orElseThrow(() ->
                        new RuntimeException("Leak report not found"));

        if (report.getStatus() != ReportStatus.MANUAL_REVIEW) {
            throw new RuntimeException(
                    "Only reports awaiting manual review can be reviewed");
        }

        if (Boolean.TRUE.equals(request.getApproved())) {
            report.setStatus(ReportStatus.RESOLVED);
        } else {
            report.setStatus(ReportStatus.REJECTED);
        }

        return convertToResponse(leakReportRepo.save(report));
    }

    @Transactional
    public LeakReportResponse updateReportStatus(
            Long reportId, UpdateReportStatusRequest request) {

        LeakReport report = leakReportRepo.findById(reportId)
                .orElseThrow(() ->
                        new RuntimeException("Leak report not found"));

        if (report.getStatus() == ReportStatus.PENDING &&
                request.getStatus() == ReportStatus.REJECTED) {

            report.setStatus(ReportStatus.REJECTED);

            return convertToResponse(leakReportRepo.save(report));
        }

        throw new RuntimeException(
                "Invalid status transition. Coordinator can only reject pending reports through this endpoint");
    }

    private LeakReportResponse convertToResponse(LeakReport report) {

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
}
