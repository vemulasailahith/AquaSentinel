package com.sample.AquaSentinel.DTO.Request;

import java.time.LocalDateTime;

import jakarta.validation.constraints.NotNull;

public class AssignmentRequest {

    @NotNull(message = "Technician id is required")
    private Long technicianId;

    private LocalDateTime dueAt;

    public Long getTechnicianId() {
        return technicianId;
    }

    public void setTechnicianId(Long technicianId) {
        this.technicianId = technicianId;
    }

    public LocalDateTime getDueAt() {
        return dueAt;
    }

    public void setDueAt(LocalDateTime dueAt) {
        this.dueAt = dueAt;
    }
}
