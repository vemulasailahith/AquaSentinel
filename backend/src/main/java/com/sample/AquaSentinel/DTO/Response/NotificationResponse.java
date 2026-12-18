package com.sample.AquaSentinel.DTO.Response;

import java.time.LocalDateTime;

public record NotificationResponse(
        Long id,
        Long issueId,
        String title,
        String message,
        String type,
        LocalDateTime readAt,
        LocalDateTime createdAt) {
}
