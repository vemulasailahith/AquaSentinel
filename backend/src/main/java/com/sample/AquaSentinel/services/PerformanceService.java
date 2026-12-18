package com.sample.AquaSentinel.services;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;

import com.sample.AquaSentinel.DTO.Response.PerformanceResponse;
import com.sample.AquaSentinel.models.IssueEvent;
import com.sample.AquaSentinel.models.Resolution;
import com.sample.AquaSentinel.models.WaterIssue;
import com.sample.AquaSentinel.models.WorkOrder;
import com.sample.AquaSentinel.repo.IssueEventRepo;
import com.sample.AquaSentinel.repo.WaterIssueRepo;

@Service
public class PerformanceService {

    private final WaterIssueRepo issueRepo;
    private final IssueEventRepo eventRepo;

    public PerformanceService(WaterIssueRepo issueRepo,
                              IssueEventRepo eventRepo) {
        this.issueRepo = issueRepo;
        this.eventRepo = eventRepo;
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('COORDINATOR')")
    public PerformanceResponse getServicePerformance() {
        List<WaterIssue> issues = issueRepo.findAll();
        long total = issues.size();
        long resolved = issues.stream()
                .filter(issue -> "RESOLVED".equals(issue.getStatus()))
                .count();

        double responseTotal = 0.0;
        int responseCount = 0;
        double closureTotal = 0.0;
        int closureCount = 0;

        for (WaterIssue issue : issues) {
            LocalDateTime observedAt = issue.getObservedAt();
            if (observedAt == null) {
                continue;
            }

            IssueEvent assignment = eventRepo
                    .findFirstByIssueIdAndNewStatusOrderByCreatedAtAsc(
                            issue.getId(), "ASSIGNED")
                    .orElse(null);
            if (assignment != null) {
                responseTotal += hoursBetween(observedAt, assignment.getCreatedAt());
                responseCount++;
            }

            WorkOrder workOrder = issue.getWorkOrder();
            Resolution resolution = workOrder == null
                    ? null
                    : workOrder.getResolution();
            if (resolution != null && resolution.getResolvedAt() != null) {
                closureTotal += hoursBetween(observedAt, resolution.getResolvedAt());
                closureCount++;
            }
        }

        PerformanceResponse response = new PerformanceResponse();
        response.setTotalIssues(total);
        response.setResolvedIssues(resolved);
        response.setOpenIssues(total - resolved);
        response.setResolutionRate(total == 0
                ? 0.0
                : ((double) resolved / total) * 100.0);
        response.setAverageResponseHours(responseCount == 0
                ? null
                : responseTotal / responseCount);
        response.setAverageClosureHours(closureCount == 0
                ? null
                : closureTotal / closureCount);
        return response;
    }

    private double hoursBetween(LocalDateTime start, LocalDateTime end) {
        return Duration.between(start, end).toSeconds() / 3600.0;
    }
}
