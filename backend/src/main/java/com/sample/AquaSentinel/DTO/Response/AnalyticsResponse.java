package com.sample.AquaSentinel.DTO.Response;

import java.util.List;
import java.util.Map;

public record AnalyticsResponse(
        long totalIssues,
        long resolvedIssues,
        double resolutionRate,
        Double medianResponseHours,
        Double averageClosureHours,
        List<CategoryCount> byCategory,
        List<TrendPoint> trend,
        List<LocationCluster> locations,
        Map<String, String> definitions) {

    public record CategoryCount(String category, long count) { }

    public record TrendPoint(String date, Double medianResponseHours, Double averageClosureHours) { }

    public record LocationCluster(String address, Double latitude, Double longitude, long count) { }
}
