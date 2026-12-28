
package com.sample.AquaSentinel.DTO.Request;

import com.sample.AquaSentinel.Enums.ReportStatus;

import jakarta.validation.constraints.NotNull;

public class UpdateReportStatusRequest {

    @NotNull(message = "Report status is required")
    private ReportStatus status;

    public ReportStatus getStatus() {
        return status;
    }

    public void setStatus(ReportStatus status) {
        this.status = status;
    }
}
