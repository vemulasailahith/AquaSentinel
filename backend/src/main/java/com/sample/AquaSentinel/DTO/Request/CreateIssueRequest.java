package com.sample.AquaSentinel.DTO.Request;

import java.time.LocalDateTime;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.PastOrPresent;

public class CreateIssueRequest {

    @NotBlank(message = "Category is required")
    @Size(max = 80, message = "Category must contain at most 80 characters")
    private String category;

    @NotBlank(message = "Description is required")
    @Size(max = 10000, message = "Description must contain at most 10000 characters")
    private String description;

    @DecimalMin(value = "-90.0", message = "Latitude must be between -90 and 90")
    @DecimalMax(value = "90.0", message = "Latitude must be between -90 and 90")
    private Double latitude;

    @DecimalMin(value = "-180.0", message = "Longitude must be between -180 and 180")
    @DecimalMax(value = "180.0", message = "Longitude must be between -180 and 180")
    private Double longitude;

    @Size(max = 255, message = "Address must contain at most 255 characters")
    private String address;

    @PastOrPresent(message = "Observation time cannot be in the future")
    private LocalDateTime observedAt;

    @Size(max = 20, message = "Estimated severity must contain at most 20 characters")
    private String estimatedSeverity;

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

    public LocalDateTime getObservedAt() {
        return observedAt;
    }

    public void setObservedAt(LocalDateTime observedAt) {
        this.observedAt = observedAt;
    }

    public String getEstimatedSeverity() {
        return estimatedSeverity;
    }

    public void setEstimatedSeverity(String estimatedSeverity) {
        this.estimatedSeverity = estimatedSeverity;
    }
}
