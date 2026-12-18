package com.sample.AquaSentinel.DTO.Response;

import java.time.LocalDateTime;

public record IssueEventResponse(Long id, Long actorId, String oldStatus,
                                 String newStatus, String note, LocalDateTime createdAt) {
}
