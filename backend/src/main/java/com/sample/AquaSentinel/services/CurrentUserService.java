package com.sample.AquaSentinel.services;

import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

import com.sample.AquaSentinel.Enums.Role;
import com.sample.AquaSentinel.models.User;
import com.sample.AquaSentinel.repo.UserRepo;

@Service
public class CurrentUserService {

    private final UserRepo userRepo;

    public CurrentUserService(UserRepo userRepo) {
        this.userRepo = userRepo;
    }

    public User requireUser(Authentication authentication) {
        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication.getName() == null
                || "anonymousUser".equals(authentication.getName())) {
            throw new ForbiddenOperationException("Authentication is required");
        }

        return userRepo.findByEmail(authentication.getName())
                .orElseThrow(() -> new ForbiddenOperationException(
                        "Authenticated user was not found"));
    }

    public void requireRole(User user, Role role) {
        if (user.getRole() != role) {
            throw new ForbiddenOperationException(
                    "This operation requires the " + role + " role");
        }
    }
}
