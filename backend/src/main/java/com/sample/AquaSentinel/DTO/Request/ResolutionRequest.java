package com.sample.AquaSentinel.DTO.Request;

import java.time.LocalDateTime;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;

public class ResolutionRequest {

    @Size(max = 10000, message = "Repair notes must contain at most 10000 characters")
    private String repairNotes;

    @PastOrPresent(message = "Resolution time cannot be in the future")
    private LocalDateTime resolvedAt;

    private String evidenceUrl;

    public String getRepairNotes() {
        return repairNotes;
    }

    public void setRepairNotes(String repairNotes) {
        this.repairNotes = repairNotes;
    }

    public LocalDateTime getResolvedAt() {
        return resolvedAt;
    }

    public void setResolvedAt(LocalDateTime resolvedAt) {
        this.resolvedAt = resolvedAt;
    }

    public String getEvidenceUrl() {
        return evidenceUrl;
    }

    public void setEvidenceUrl(String evidenceUrl) {
        this.evidenceUrl = evidenceUrl;
    }
}
