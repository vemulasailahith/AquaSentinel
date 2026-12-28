
package com.sample.AquaSentinel.DTO.Response;

public class DashboardStatsResponse {

    private long totalReports;
    private long pendingReports;
    private long inProgressReports;
    private long awaitingVerificationReports;
    private long autoVerifiedReports;
    private long manualReviewReports;
    private long resolvedReports;
    private long rejectedReports;
    private long totalTechnicians;

    public DashboardStatsResponse(
            long totalReports,
            long pendingReports,
            long inProgressReports,
            long awaitingVerificationReports,
            long autoVerifiedReports,
            long manualReviewReports,
            long resolvedReports,
            long rejectedReports,
            long totalTechnicians) {

        this.totalReports = totalReports;
        this.pendingReports = pendingReports;
        this.inProgressReports = inProgressReports;
        this.awaitingVerificationReports = awaitingVerificationReports;
        this.autoVerifiedReports = autoVerifiedReports;
        this.manualReviewReports = manualReviewReports;
        this.resolvedReports = resolvedReports;
        this.rejectedReports = rejectedReports;
        this.totalTechnicians = totalTechnicians;
    }

    public long getTotalReports() { return totalReports; }
    public long getPendingReports() { return pendingReports; }
    public long getInProgressReports() { return inProgressReports; }
    public long getAwaitingVerificationReports() { return awaitingVerificationReports; }
    public long getAutoVerifiedReports() { return autoVerifiedReports; }
    public long getManualReviewReports() { return manualReviewReports; }
    public long getResolvedReports() { return resolvedReports; }
    public long getRejectedReports() { return rejectedReports; }
    public long getTotalTechnicians() { return totalTechnicians; }
}
