package com.sample.AquaSentinel.DTO.Request;

import com.fasterxml.jackson.annotation.JsonAlias;

public class TriageIssueRequest {

    private String priority;

    @JsonAlias("duplicateOfIssueId")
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
