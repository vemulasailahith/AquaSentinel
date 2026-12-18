package com.sample.AquaSentinel.DTO.Response;

import java.time.LocalDateTime;

public class IssueResponse {

    private Long id;
    private Long reporterId;
    private String category;
    private String description;
    private Double latitude;
    private Double longitude;
    private String address;
    private String priority;
    private String estimatedSeverity;
    private String status;
    private LocalDateTime observedAt;
    private Long duplicateOfIssueId;
    private Long workOrderId;
    private String canonicalStatus;
    private String reviewOutcome;
    private String reviewNote;
    private LocalDateTime reviewedAt;
    private Long reviewedById;
    private Integer reopenCount;
    private Long updatedById;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private ResolutionResponse resolution;

    public Long getWorkOrderId() { return workOrderId; }
    public void setWorkOrderId(Long value) { workOrderId = value; }
    public String getCanonicalStatus() { return canonicalStatus; }
    public void setCanonicalStatus(String value) { canonicalStatus = value; }
    public ResolutionResponse getResolution() { return resolution; }
    public void setResolution(ResolutionResponse value) { resolution = value; }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getReporterId() {
        return reporterId;
    }

    public void setReporterId(Long reporterId) {
        this.reporterId = reporterId;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Double getLatitude() {
        return latitude;
    }

    public void setLatitude(Double latitude) {
        this.latitude = latitude;
    }

    public Double getLongitude() {
        return longitude;
    }

    public void setLongitude(Double longitude) {
        this.longitude = longitude;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getPriority() {
        return priority;
    }

    public void setPriority(String priority) {
        this.priority = priority;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public LocalDateTime getObservedAt() {
        return observedAt;
    }

    public void setObservedAt(LocalDateTime observedAt) {
        this.observedAt = observedAt;
    }

    public Long getDuplicateOfIssueId() {
        return duplicateOfIssueId;
    }

    public void setDuplicateOfIssueId(Long duplicateOfIssueId) {
        this.duplicateOfIssueId = duplicateOfIssueId;
    }

    public String getEstimatedSeverity() { return estimatedSeverity; }
    public void setEstimatedSeverity(String estimatedSeverity) { this.estimatedSeverity = estimatedSeverity; }
    public String getReviewOutcome() { return reviewOutcome; }
    public void setReviewOutcome(String reviewOutcome) { this.reviewOutcome = reviewOutcome; }
    public String getReviewNote() { return reviewNote; }
    public void setReviewNote(String reviewNote) { this.reviewNote = reviewNote; }
    public LocalDateTime getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(LocalDateTime reviewedAt) { this.reviewedAt = reviewedAt; }
    public Long getReviewedById() { return reviewedById; }
    public void setReviewedById(Long reviewedById) { this.reviewedById = reviewedById; }
    public Integer getReopenCount() { return reopenCount; }
    public void setReopenCount(Integer reopenCount) { this.reopenCount = reopenCount; }
    public Long getUpdatedById() { return updatedById; }
    public void setUpdatedById(Long updatedById) { this.updatedById = updatedById; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
