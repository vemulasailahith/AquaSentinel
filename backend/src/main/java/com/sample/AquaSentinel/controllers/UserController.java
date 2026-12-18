package com.sample.AquaSentinel.controllers;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import com.sample.AquaSentinel.DTO.Response.PageResponse;
import com.sample.AquaSentinel.DTO.Response.UserResponse;
import com.sample.AquaSentinel.services.CurrentUserService;
import com.sample.AquaSentinel.services.UserService;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final CurrentUserService current;
    private final UserService users;

    public UserController(CurrentUserService current, UserService users) {
        this.current = current;
        this.users = users;
    }

    @GetMapping("/me")
    public UserResponse me(Authentication authentication) {
        var user = current.requireUser(authentication);
        return new UserResponse(user.getId(), user.getName(), user.getEmail(),
                user.getRole().name(), user.getCreatedAt(), user.getUpdatedAt());
    }

    @GetMapping("/technicians")
    public PageResponse<UserResponse> technicians(@RequestParam(defaultValue = "0") int page,
                                                @RequestParam(defaultValue = "20") int size) {
        return users.technicians(page, size);
    }
}
