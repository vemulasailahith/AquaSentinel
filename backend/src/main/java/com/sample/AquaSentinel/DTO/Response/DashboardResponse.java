package com.sample.AquaSentinel.DTO.Response;

import java.util.Map;

public record DashboardResponse(
        long total,
        long active,
        long resolved,
        long overdue,
        String role,
        Map<String, Long> breakdown) {

    public DashboardResponse(long total, long active, long resolved, long overdue) {
        this(total, active, resolved, overdue, null, Map.of());
    }
}
