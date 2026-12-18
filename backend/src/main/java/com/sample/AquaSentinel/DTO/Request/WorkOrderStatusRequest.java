package com.sample.AquaSentinel.DTO.Request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class WorkOrderStatusRequest {

    @NotBlank(message = "Status is required")
    @Size(max = 30, message = "Status must contain at most 30 characters")
    private String status;

    @Size(max = 5000, message = "Note must contain at most 5000 characters")
    private String note;

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }
}
