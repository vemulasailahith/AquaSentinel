package com.sample.AquaSentinel.DTO.Request;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Positive;

public class TriageIssueRequest {

    @Size(max = 20, message = "Priority must contain at most 20 characters")
    private String priority;

    @JsonAlias("duplicateOfIssueId")
    @Positive
    private Long duplicateIssueId;

    public String getPriority() {
        return priority;
    }

    public void setPriority(String priority) {
        this.priority = priority;
    }

    public Long getDuplicateIssueId() {
        return duplicateIssueId;
    }

    public void setDuplicateIssueId(Long duplicateIssueId) {
        this.duplicateIssueId = duplicateIssueId;
    }
}
