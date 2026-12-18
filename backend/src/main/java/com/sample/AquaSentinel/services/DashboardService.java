package com.sample.AquaSentinel.services;

import java.time.LocalDateTime;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.AquaSentinel.DTO.Response.DashboardResponse;
import com.sample.AquaSentinel.models.User;
import com.sample.AquaSentinel.repo.WaterIssueRepo;
import com.sample.AquaSentinel.repo.WorkOrderRepo;

@Service
public class DashboardService {
    private final WaterIssueRepo issues;
    private final WorkOrderRepo workOrders;

    public DashboardService(WaterIssueRepo issues, WorkOrderRepo workOrders) {
        this.issues = issues;
        this.workOrders = workOrders;
    }

    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated() and #user.email == authentication.name")
    public DashboardResponse summary(User user) {
        long total;
        long resolved;
        long active;
        long overdue = 0;
        switch (user.getRole()) {
            case REPORTER -> {
                total = issues.countByReporterId(user.getId());
                resolved = issues.countByReporterIdAndStatus(user.getId(), "RESOLVED");
                active = total - resolved - issues.countByReporterIdAndStatus(user.getId(), "DUPLICATE");
            }
            case TECHNICIAN -> {
                total = workOrders.countByTechnician(user);
                resolved = workOrders.countByTechnicianIdAndStatus(user.getId(), "RESOLVED");
                active = total - resolved;
                overdue = workOrders.countByTechnicianIdAndStatusNotAndDueAtBefore(
                        user.getId(), "RESOLVED", LocalDateTime.now());
            }
            default -> {
                total = issues.count();
                resolved = issues.countByStatus("RESOLVED");
                active = total - resolved - issues.countByStatus("DUPLICATE");
                overdue = workOrders.countByStatusNotAndDueAtBefore("RESOLVED", LocalDateTime.now());
            }
        }
        return new DashboardResponse(total, active, resolved, overdue);
    }
}
