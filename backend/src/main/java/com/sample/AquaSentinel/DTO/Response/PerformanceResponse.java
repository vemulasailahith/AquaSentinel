package com.sample.AquaSentinel.DTO.Response;

public class PerformanceResponse {

    private long totalIssues;
    private long resolvedIssues;
    private long openIssues;
    private double resolutionRate;
    private Double averageResponseHours;
    private Double averageClosureHours;

    public long getTotalIssues() {
        return totalIssues;
    }

    public void setTotalIssues(long totalIssues) {
        this.totalIssues = totalIssues;
    }

    public long getResolvedIssues() {
        return resolvedIssues;
    }

    public void setResolvedIssues(long resolvedIssues) {
        this.resolvedIssues = resolvedIssues;
    }

    public long getOpenIssues() {
        return openIssues;
    }

    public void setOpenIssues(long openIssues) {
        this.openIssues = openIssues;
    }

    public double getResolutionRate() {
        return resolutionRate;
    }

    public void setResolutionRate(double resolutionRate) {
        this.resolutionRate = resolutionRate;
    }

    public Double getAverageResponseHours() {
        return averageResponseHours;
    }

    public void setAverageResponseHours(Double averageResponseHours) {
        this.averageResponseHours = averageResponseHours;
    }

    public Double getAverageClosureHours() {
        return averageClosureHours;
    }

    public void setAverageClosureHours(Double averageClosureHours) {
        this.averageClosureHours = averageClosureHours;
    }
}
