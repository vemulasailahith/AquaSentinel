package com.sample.AquaSentinel.DTO.Request;

import java.time.LocalDateTime;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Future;

public class AssignmentRequest {

    @NotNull(message = "Technician id is required")
    @Positive
    private Long technicianId;

    @Future(message = "Due time must be in the future")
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
