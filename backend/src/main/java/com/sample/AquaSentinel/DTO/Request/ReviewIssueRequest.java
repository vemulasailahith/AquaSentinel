package com.sample.AquaSentinel.DTO.Request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class ReviewIssueRequest {

    @NotBlank(message = "Review outcome is required")
    @Size(max = 30, message = "Review outcome must contain at most 30 characters")
    private String outcome;

    @NotBlank(message = "Review note is required")
    @Size(max = 5000, message = "Review note must contain at most 5000 characters")
    private String note;

    public String getOutcome() {
        return outcome;
    }

    public void setOutcome(String outcome) {
        this.outcome = outcome;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }
}
