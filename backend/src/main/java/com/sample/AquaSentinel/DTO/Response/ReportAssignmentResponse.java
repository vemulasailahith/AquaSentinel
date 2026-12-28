
package com.sample.AquaSentinel.DTO.Response;

import java.time.LocalDateTime;

public class ReportAssignmentResponse {

    private Long assignmentId;
    private Long reportId;
    private String reportTitle;
    private String technicianName;
    private String technicianEmail;
    private LocalDateTime assignedAt;

    public ReportAssignmentResponse(
            Long assignmentId,
            Long reportId,
            String reportTitle,
            String technicianName,
            String technicianEmail,
            LocalDateTime assignedAt) {

        this.assignmentId = assignmentId;
        this.reportId = reportId;
        this.reportTitle = reportTitle;
        this.technicianName = technicianName;
        this.technicianEmail = technicianEmail;
        this.assignedAt = assignedAt;
    }

    public Long getAssignmentId() {
        return assignmentId;
    }

    public Long getReportId() {
        return reportId;
    }

    public String getReportTitle() {
        return reportTitle;
    }

    public String getTechnicianName() {
        return technicianName;
    }

    public String getTechnicianEmail() {
        return technicianEmail;
    }

    public LocalDateTime getAssignedAt() {
        return assignedAt;
    }
}
