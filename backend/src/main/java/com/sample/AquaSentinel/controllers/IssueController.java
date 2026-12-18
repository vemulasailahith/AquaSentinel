package com.sample.AquaSentinel.controllers;

import java.time.LocalDate;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

import com.sample.AquaSentinel.DTO.Request.AssignmentRequest;
import com.sample.AquaSentinel.DTO.Request.CreateIssueRequest;
import com.sample.AquaSentinel.DTO.Request.FeedbackRequest;
import com.sample.AquaSentinel.DTO.Request.ReopenIssueRequest;
import com.sample.AquaSentinel.DTO.Request.ReviewIssueRequest;
import com.sample.AquaSentinel.DTO.Request.TriageIssueRequest;
import com.sample.AquaSentinel.DTO.Response.FeedbackResponse;
import com.sample.AquaSentinel.DTO.Response.IssueEventResponse;
import com.sample.AquaSentinel.DTO.Response.IssueResponse;
import com.sample.AquaSentinel.DTO.Response.PageResponse;
import com.sample.AquaSentinel.DTO.Response.WorkOrderResponse;
import com.sample.AquaSentinel.Enums.Role;
import com.sample.AquaSentinel.models.User;
import com.sample.AquaSentinel.services.CurrentUserService;
import com.sample.AquaSentinel.services.FeedbackService;
import com.sample.AquaSentinel.services.IssueService;

@RestController
@RequestMapping("/api/issues")
public class IssueController {

    private final IssueService issueService;
    private final FeedbackService feedbackService;
    private final CurrentUserService currentUserService;

    public IssueController(IssueService issueService,
                           FeedbackService feedbackService,
                           CurrentUserService currentUserService) {
        this.issueService = issueService;
        this.feedbackService = feedbackService;
        this.currentUserService = currentUserService;
    }

    @PostMapping
    public ResponseEntity<IssueResponse> createIssue(
            @Valid @RequestBody CreateIssueRequest request,
            Authentication authentication) {
        User reporter = currentUserService.requireUser(authentication);
        currentUserService.requireRole(reporter, Role.REPORTER);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(issueService.create(request, reporter));
    }

    @GetMapping
    public ResponseEntity<PageResponse<IssueResponse>> searchIssues(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String area,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String query,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication authentication) {
        User coordinator = currentUserService.requireUser(authentication);
        currentUserService.requireRole(coordinator, Role.COORDINATOR);
        String effectiveSearch = (search != null && !search.isBlank()) ? search : query;
        return ResponseEntity.ok(issueService.search(status, area, category, from, to, effectiveSearch, page, size));
    }

    @GetMapping("/mine")
    public PageResponse<IssueResponse> myIssues(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String area,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String query,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication authentication) {
        User reporter = currentUserService.requireUser(authentication);
        currentUserService.requireRole(reporter, Role.REPORTER);
        String effectiveSearch = (search != null && !search.isBlank()) ? search : query;
        return issueService.listMine(reporter, status, area, category, from, to, effectiveSearch, page, size);
    }

    @GetMapping("/{id}")
    public IssueResponse detail(@PathVariable Long id, Authentication authentication) {
        return issueService.detail(id, currentUserService.requireUser(authentication));
    }

    @GetMapping("/{id}/history")
    public PageResponse<IssueEventResponse> history(@PathVariable Long id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size, Authentication authentication) {
        return issueService.history(id, currentUserService.requireUser(authentication), page, size);
    }

    @PatchMapping("/{id}/review")
    public ResponseEntity<IssueResponse> review(
            @PathVariable Long id,
            @Valid @RequestBody ReviewIssueRequest request,
            Authentication authentication) {
        User coordinator = currentUserService.requireUser(authentication);
        currentUserService.requireRole(coordinator, Role.COORDINATOR);
        return ResponseEntity.ok(issueService.review(id, request, coordinator));
    }

    @PatchMapping("/{id}/triage")
    public ResponseEntity<IssueResponse> triage(
            @PathVariable Long id,
            @Valid @RequestBody TriageIssueRequest request,
            Authentication authentication) {
        User coordinator = currentUserService.requireUser(authentication);
        currentUserService.requireRole(coordinator, Role.COORDINATOR);
        return ResponseEntity.ok(issueService.triage(id, request, coordinator));
    }

    @PostMapping("/{id}/assignments")
    public ResponseEntity<WorkOrderResponse> assign(
            @PathVariable Long id,
            @Valid @RequestBody AssignmentRequest request,
            Authentication authentication) {
        User coordinator = currentUserService.requireUser(authentication);
        currentUserService.requireRole(coordinator, Role.COORDINATOR);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(issueService.assign(id, request, coordinator));
    }

    @PostMapping("/{id}/reopen")
    public ResponseEntity<IssueResponse> reopen(
            @PathVariable Long id,
            @Valid @RequestBody ReopenIssueRequest request,
            Authentication authentication) {
        User coordinator = currentUserService.requireUser(authentication);
        currentUserService.requireRole(coordinator, Role.COORDINATOR);
        return ResponseEntity.ok(issueService.reopen(id, request, coordinator));
    }

    @PostMapping("/{id}/feedback")
    public ResponseEntity<FeedbackResponse> feedback(
            @PathVariable Long id,
            @Valid @RequestBody FeedbackRequest request,
            Authentication authentication) {
        User reporter = currentUserService.requireUser(authentication);
        currentUserService.requireRole(reporter, Role.REPORTER);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(feedbackService.create(id, request, reporter));
    }

    @GetMapping("/{id}/feedback/mine")
    public ResponseEntity<FeedbackResponse> myFeedback(@PathVariable Long id, Authentication authentication) {
        var result = feedbackService.mine(id, currentUserService.requireUser(authentication));
        return result == null ? ResponseEntity.noContent().build() : ResponseEntity.ok(result);
    }
}
