
package com.sample.AquaSentinel.services;

import org.springframework.stereotype.Service;

import com.sample.AquaSentinel.DTO.Response.DashboardStatsResponse;
import com.sample.AquaSentinel.Enums.ReportStatus;
import com.sample.AquaSentinel.Enums.Role;
import com.sample.AquaSentinel.repo.LeakReportRepo;
import com.sample.AquaSentinel.repo.UserRepo;

@Service
public class DashboardService {

    private final LeakReportRepo leakReportRepo;
    private final UserRepo userRepo;

    public DashboardService(
            LeakReportRepo leakReportRepo,
            UserRepo userRepo) {

        this.leakReportRepo = leakReportRepo;
        this.userRepo = userRepo;
    }

    public DashboardStatsResponse getDashboardStats() {

        long totalReports = leakReportRepo.count();

        long pendingReports =
                leakReportRepo.countByStatus(ReportStatus.PENDING);

        long inProgressReports =
                leakReportRepo.countByStatus(ReportStatus.IN_PROGRESS);

        long awaitingVerificationReports =
                leakReportRepo.countByStatus(
                        ReportStatus.AWAITING_VERIFICATION);

        long autoVerifiedReports =
                leakReportRepo.countByStatus(ReportStatus.AUTO_VERIFIED);

        long manualReviewReports =
                leakReportRepo.countByStatus(ReportStatus.MANUAL_REVIEW);

        long resolvedReports =
                leakReportRepo.countByStatus(ReportStatus.RESOLVED);

        long rejectedReports =
                leakReportRepo.countByStatus(ReportStatus.REJECTED);

        long totalTechnicians =
                userRepo.countByRole(Role.TECHNICIAN);

        return new DashboardStatsResponse(
                totalReports,
                pendingReports,
                inProgressReports,
                awaitingVerificationReports,
                autoVerifiedReports,
                manualReviewReports,
                resolvedReports,
                rejectedReports,
                totalTechnicians
        );
    }
}
