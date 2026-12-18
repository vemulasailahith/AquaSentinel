package com.sample.AquaSentinel.DTO.Request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class ReopenIssueRequest {

    @NotBlank(message = "Reason for reopening is required")
    @Size(max = 5000, message = "Reason must contain at most 5000 characters")
    private String reason;

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }
}
