
package com.sample.AquaSentinel.DTO.Response;

import java.time.LocalDateTime;

public class LeakReportResponse {

    private Long id;
    private String title;
    private String description;
    private String location;
    private Double latitude;
    private Double longitude;
    private String imagePath;
    private String completionImagePath;
    private String status;
    private LocalDateTime reportedAt;
    private LocalDateTime completedAt;
    private String reporterName;

    public LeakReportResponse(
            Long id,
            String title,
            String description,
            String location,
            Double latitude,
            Double longitude,
            String imagePath,
            String completionImagePath,
            String status,
            LocalDateTime reportedAt,
            LocalDateTime completedAt,
            String reporterName) {

        this.id = id;
        this.title = title;
        this.description = description;
        this.location = location;
        this.latitude = latitude;
        this.longitude = longitude;
        this.imagePath = imagePath;
        this.completionImagePath = completionImagePath;
        this.status = status;
        this.reportedAt = reportedAt;
        this.completedAt = completedAt;
        this.reporterName = reporterName;
    }

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public String getLocation() { return location; }
    public Double getLatitude() { return latitude; }
    public Double getLongitude() { return longitude; }
    public String getImagePath() { return imagePath; }
    public String getCompletionImagePath() { return completionImagePath; }
    public String getStatus() { return status; }
    public LocalDateTime getReportedAt() { return reportedAt; }
    public LocalDateTime getCompletedAt() { return completedAt; }
    public String getReporterName() { return reporterName; }
}
