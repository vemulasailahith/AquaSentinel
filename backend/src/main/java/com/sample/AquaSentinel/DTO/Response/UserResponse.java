package com.sample.AquaSentinel.DTO.Response;

import java.time.LocalDateTime;

public record UserResponse(
        Long id,
        String name,
        String email,
        String role,
        LocalDateTime createdAt,
        LocalDateTime updatedAt) {

    public UserResponse(Long id, String name, String email, String role) {
        this(id, name, email, role, null, null);
    }
}
