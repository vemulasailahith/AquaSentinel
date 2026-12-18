package com.sample.AquaSentinel.controllers;

import java.util.Map;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import com.sample.AquaSentinel.DTO.Response.DashboardResponse;
import com.sample.AquaSentinel.services.CurrentUserService;
import com.sample.AquaSentinel.services.DashboardService;
import com.sample.AquaSentinel.services.WorkflowRules;

@RestController
@RequestMapping("/api")
public class DashboardController {
    private final CurrentUserService current;
    private final DashboardService dashboard;

    public DashboardController(CurrentUserService current, DashboardService dashboard) {
        this.current = current;
        this.dashboard = dashboard;
    }

    @GetMapping("/dashboard")
    public DashboardResponse summary(Authentication authentication) {
        return dashboard.summary(current.requireUser(authentication));
    }

    @GetMapping("/options")
    public Map<String, Object> options() {
        return Map.of(
                "categories", WorkflowRules.Category.values(),
                "priorities", WorkflowRules.Priority.values(),
                "statuses", WorkflowRules.IssueStatus.values(),
                "reviewOutcomes", WorkflowRules.ReviewOutcome.values(),
                "mediaPurposes", WorkflowRules.MediaPurpose.values());
    }
}
