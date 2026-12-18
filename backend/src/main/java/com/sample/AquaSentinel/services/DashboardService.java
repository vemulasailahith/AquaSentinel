package com.sample.AquaSentinel.services;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.AquaSentinel.DTO.Response.DashboardResponse;
import com.sample.AquaSentinel.models.User;
import com.sample.AquaSentinel.repo.WaterIssueRepo;
import com.sample.AquaSentinel.repo.WorkOrderRepo;

@Service
public class DashboardService {
    private static final List<String> CLOSED_STATUSES = List.of("RESOLVED", "DUPLICATE");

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
        Map<String, Long> breakdown = new LinkedHashMap<>();
        switch (user.getRole()) {
            case REPORTER -> {
                total = issues.countByReporterId(user.getId());
                long open = issues.countByReporterIdAndStatus(user.getId(), "OPEN");
                long assigned = issues.countByReporterIdAndStatus(user.getId(), "ASSIGNED");
                long inField = issues.countByReporterIdAndStatus(user.getId(), "ACCEPTED")
                        + issues.countByReporterIdAndStatus(user.getId(), "INSPECTING")
                        + issues.countByReporterIdAndStatus(user.getId(), "IN_PROGRESS");
                long duplicates = issues.countByReporterIdAndStatus(user.getId(), "DUPLICATE");
                resolved = issues.countByReporterIdAndStatus(user.getId(), "RESOLVED");
                active = total - resolved - duplicates;
                breakdown.put("open", open);
                breakdown.put("assigned", assigned);
                breakdown.put("inProgress", inField);
                breakdown.put("resolved", resolved);
                breakdown.put("duplicates", duplicates);
            }
            case TECHNICIAN -> {
                total = workOrders.countByTechnician(user);
                long assigned = workOrders.countByTechnicianIdAndStatus(user.getId(), "ASSIGNED");
                long accepted = workOrders.countByTechnicianIdAndStatus(user.getId(), "ACCEPTED");
                long inspecting = workOrders.countByTechnicianIdAndStatus(user.getId(), "INSPECTING");
                long inProgress = workOrders.countByTechnicianIdAndStatus(user.getId(), "IN_PROGRESS");
                resolved = workOrders.countByTechnicianIdAndStatus(user.getId(), "RESOLVED");
                active = total - resolved;
                overdue = workOrders.countByTechnicianIdAndStatusNotAndDueAtBefore(
                        user.getId(), "RESOLVED", LocalDateTime.now());
                breakdown.put("assigned", assigned);
                breakdown.put("accepted", accepted);
                breakdown.put("inspecting", inspecting);
                breakdown.put("inProgress", inProgress);
                breakdown.put("resolved", resolved);
                breakdown.put("overdue", overdue);
            }
            default -> {
                total = issues.count();
                long open = issues.countByStatus("OPEN");
                long reopened = issues.countByStatus("REOPENED");
                long assigned = issues.countByStatus("ASSIGNED");
                long inField = issues.countByStatus("ACCEPTED")
                        + issues.countByStatus("INSPECTING")
                        + issues.countByStatus("IN_PROGRESS");
                long duplicates = issues.countByStatus("DUPLICATE");
                resolved = issues.countByStatus("RESOLVED");
                active = total - resolved - duplicates;
                overdue = workOrders.countByStatusNotAndDueAtBefore("RESOLVED", LocalDateTime.now());
                long criticalActive = issues.countByPriorityAndStatusNotIn("CRITICAL", CLOSED_STATUSES);
                long highActive = issues.countByPriorityAndStatusNotIn("HIGH", CLOSED_STATUSES);
                breakdown.put("open", open);
                breakdown.put("reopened", reopened);
                breakdown.put("assigned", assigned);
                breakdown.put("inProgress", inField);
                breakdown.put("resolved", resolved);
                breakdown.put("duplicates", duplicates);
                breakdown.put("overdue", overdue);
                breakdown.put("criticalActive", criticalActive);
                breakdown.put("highActive", highActive);
            }
        }
        return new DashboardResponse(total, active, resolved, overdue, user.getRole().name(), breakdown);
    }
}
