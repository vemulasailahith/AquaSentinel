package com.sample.AquaSentinel.DTO.Response;

import java.time.LocalDateTime;

public record MediaResponse(
        Long id,
        Long issueId,
        String fileUrl,
        String mediaType,
        String purpose,
        String originalName,
        Long fileSize,
        LocalDateTime uploadedAt) {
}
