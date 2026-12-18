package com.sample.AquaSentinel.services;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.AquaSentinel.DTO.Response.AnalyticsResponse;
import com.sample.AquaSentinel.DTO.Response.AnalyticsResponse.CategoryCount;
import com.sample.AquaSentinel.DTO.Response.AnalyticsResponse.LocationCluster;
import com.sample.AquaSentinel.DTO.Response.AnalyticsResponse.TrendPoint;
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
    private final IssueService issueService;

    public PerformanceService(WaterIssueRepo issueRepo,
                              IssueEventRepo eventRepo,
                              IssueService issueService) {
        this.issueRepo = issueRepo;
        this.eventRepo = eventRepo;
        this.issueService = issueService;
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

    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('COORDINATOR')")
    public AnalyticsResponse getAnalytics(LocalDate from, LocalDate to, String category, String status) {
        IssueService.FilterCriteria filters = issueService.validateFilters(status, null, category, from, to, null);
        List<WaterIssue> filtered = issueRepo.findFiltered(
                filters.status(), null, filters.category(), filters.fromDate(), filters.toDate(), null);

        long total = filtered.size();
        long resolved = filtered.stream().filter(i -> "RESOLVED".equals(i.getStatus())).count();
        double rate = total == 0 ? 0.0 : ((double) resolved / total) * 100.0;

        List<Double> responseHours = new ArrayList<>();
        List<Double> closureHours = new ArrayList<>();
        Map<String, Long> categoryCounts = new LinkedHashMap<>();
        Map<LocalDate, List<Double>> trendResponses = new TreeMap<>();
        Map<LocalDate, List<Double>> trendClosures = new TreeMap<>();
        Map<String, LocationAccumulator> locationBuckets = new LinkedHashMap<>();

        for (WaterIssue issue : filtered) {
            categoryCounts.merge(issue.getCategory(), 1L, Long::sum);

            LocalDateTime start = issue.getCreatedAt() != null ? issue.getCreatedAt() : issue.getObservedAt();
            LocalDate bucketDate = start != null ? start.toLocalDate() : LocalDate.now();

            IssueEvent assignment = eventRepo
                    .findFirstByIssueIdAndNewStatusOrderByCreatedAtAsc(issue.getId(), "ASSIGNED")
                    .orElse(null);
            if (start != null && assignment != null) {
                double hours = Math.max(0.0, hoursBetween(start, assignment.getCreatedAt()));
                responseHours.add(hours);
                trendResponses.computeIfAbsent(bucketDate, k -> new ArrayList<>()).add(hours);
            }

            WorkOrder workOrder = issue.getWorkOrder();
            Resolution resolution = workOrder == null ? null : workOrder.getResolution();
            if (start != null && resolution != null && resolution.getResolvedAt() != null) {
                double hours = Math.max(0.0, hoursBetween(start, resolution.getResolvedAt()));
                closureHours.add(hours);
                trendClosures.computeIfAbsent(bucketDate, k -> new ArrayList<>()).add(hours);
            }

            String locKey = locationKey(issue);
            if (locKey != null) {
                locationBuckets.computeIfAbsent(locKey, k -> new LocationAccumulator(
                        issue.getAddress(), issue.getLatitude(), issue.getLongitude())).count++;
            }
        }

        List<CategoryCount> byCategory = categoryCounts.entrySet().stream()
                .map(e -> new CategoryCount(e.getKey(), e.getValue()))
                .toList();

        List<LocalDate> allDates = new ArrayList<>(trendResponses.keySet());
        for (LocalDate d : trendClosures.keySet()) {
            if (!trendResponses.containsKey(d)) {
                allDates.add(d);
            }
        }
        Collections.sort(allDates);
        List<TrendPoint> trend = allDates.stream()
                .map(d -> new TrendPoint(
                        d.toString(),
                        median(trendResponses.getOrDefault(d, List.of())),
                        mean(trendClosures.getOrDefault(d, List.of()))))
                .toList();

        List<LocationCluster> locations = locationBuckets.values().stream()
                .sorted(Comparator.comparingLong((LocationAccumulator a) -> a.count).reversed())
                .limit(15)
                .map(a -> new LocationCluster(a.address, a.latitude, a.longitude, a.count))
                .toList();

        Map<String, String> definitions = Map.of(
                "response", "Elapsed time from report submission (or observation if createdAt is absent) to first technician assignment.",
                "closure", "Resolved reports divided by all matching reports in the active filter window.",
                "eligibility", "Submitted records are not independently verified environmental outcomes; no litres saved are inferred without flow measurements."
        );

        return new AnalyticsResponse(
                total,
                resolved,
                rate,
                median(responseHours),
                mean(closureHours),
                byCategory,
                trend,
                locations,
                definitions);
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('COORDINATOR')")
    public String exportIssuesCsv(String status, String area, String category,
                                  LocalDate from, LocalDate to, String search) {
        IssueService.FilterCriteria filters = issueService.validateFilters(status, area, category, from, to, search);
        List<WaterIssue> rows = issueRepo.findFiltered(
                filters.status(), filters.area(), filters.category(),
                filters.fromDate(), filters.toDate(), filters.search());

        StringBuilder csv = new StringBuilder();
        csv.append("ID,Category,Status,Priority,Estimated Severity,Address,Latitude,Longitude,Observed At,Created At,Updated At,Reopen Count,Duplicate Of\n");
        for (WaterIssue issue : rows) {
            csv.append(csvCell("AQ-" + String.format("%04d", issue.getId()))).append(',')
                    .append(csvCell(issue.getCategory())).append(',')
                    .append(csvCell(issue.getStatus())).append(',')
                    .append(csvCell(issue.getPriority())).append(',')
                    .append(csvCell(issue.getEstimatedSeverity())).append(',')
                    .append(csvCell(issue.getAddress())).append(',')
                    .append(csvCell(issue.getLatitude() == null ? "" : issue.getLatitude().toString())).append(',')
                    .append(csvCell(issue.getLongitude() == null ? "" : issue.getLongitude().toString())).append(',')
                    .append(csvCell(issue.getObservedAt() == null ? "" : issue.getObservedAt().toString())).append(',')
                    .append(csvCell(issue.getCreatedAt() == null ? "" : issue.getCreatedAt().toString())).append(',')
                    .append(csvCell(issue.getUpdatedAt() == null ? "" : issue.getUpdatedAt().toString())).append(',')
                    .append(issue.getReopenCount() == null ? 0 : issue.getReopenCount()).append(',')
                    .append(csvCell(issue.getDuplicateOfIssue() == null ? "" : "AQ-" + String.format("%04d", issue.getDuplicateOfIssue().getId())))
                    .append('\n');
        }
        return csv.toString();
    }

    private String locationKey(WaterIssue issue) {
        if (issue.getAddress() != null && !issue.getAddress().isBlank()) {
            return "addr:" + issue.getAddress().trim().toLowerCase(Locale.ROOT);
        }
        if (issue.getLatitude() != null && issue.getLongitude() != null) {
            return String.format(Locale.ROOT, "geo:%.3f,%.3f", issue.getLatitude(), issue.getLongitude());
        }
        return null;
    }

    private Double median(List<Double> values) {
        if (values == null || values.isEmpty()) return null;
        List<Double> sorted = new ArrayList<>(values);
        Collections.sort(sorted);
        int mid = sorted.size() / 2;
        if (sorted.size() % 2 == 1) {
            return sorted.get(mid);
        }
        return (sorted.get(mid - 1) + sorted.get(mid)) / 2.0;
    }

    private Double mean(List<Double> values) {
        if (values == null || values.isEmpty()) return null;
        double sum = 0.0;
        for (double v : values) {
            sum += v;
        }
        return sum / values.size();
    }

    private double hoursBetween(LocalDateTime start, LocalDateTime end) {
        return Duration.between(start, end).toSeconds() / 3600.0;
    }

    private String csvCell(String raw) {
        if (raw == null) return "";
        String value = raw;
        if (!value.isEmpty() && "=+-@\t\r".indexOf(value.charAt(0)) >= 0) {
            value = "'" + value;
        }
        return '"' + value.replace("\"", "\"\"") + '"';
    }

    private static final class LocationAccumulator {
        final String address;
        final Double latitude;
        final Double longitude;
        long count = 0;

        LocationAccumulator(String address, Double latitude, Double longitude) {
            this.address = address;
            this.latitude = latitude;
            this.longitude = longitude;
        }
    }
}
