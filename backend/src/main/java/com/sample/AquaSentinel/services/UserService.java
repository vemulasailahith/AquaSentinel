package com.sample.AquaSentinel.services;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.AquaSentinel.DTO.Response.PageResponse;
import com.sample.AquaSentinel.DTO.Response.UserResponse;
import com.sample.AquaSentinel.Enums.Role;
import com.sample.AquaSentinel.repo.UserRepo;

@Service
public class UserService {
    private final UserRepo users;

    public UserService(UserRepo users) { this.users = users; }

    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('COORDINATOR')")
    public PageResponse<UserResponse> technicians(int page, int size) {
        IssueService.pageRequest(page, size);
        return PageResponse.from(users.findByRole(Role.TECHNICIAN,
                PageRequest.of(page, size, Sort.by("name", "id")))
                .map(user -> new UserResponse(user.getId(), user.getName(), user.getEmail(),
                        user.getRole().name(), user.getCreatedAt(), user.getUpdatedAt())));
    }
}
