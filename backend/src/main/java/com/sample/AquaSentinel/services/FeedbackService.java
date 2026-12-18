package com.sample.AquaSentinel.services;

import org.springframework.stereotype.Service;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.transaction.annotation.Transactional;

import com.sample.AquaSentinel.DTO.Request.FeedbackRequest;
import com.sample.AquaSentinel.DTO.Response.FeedbackResponse;
import com.sample.AquaSentinel.models.Feedback;
import com.sample.AquaSentinel.models.User;
import com.sample.AquaSentinel.models.WaterIssue;
import com.sample.AquaSentinel.repo.FeedbackRepo;

@Service
@Validated
public class FeedbackService {

    private final FeedbackRepo feedbackRepo;
    private final IssueService issueService;

    public FeedbackService(FeedbackRepo feedbackRepo,
                           IssueService issueService) {
        this.feedbackRepo = feedbackRepo;
        this.issueService = issueService;
    }

    @Transactional
    @PreAuthorize("hasRole('REPORTER') and #reporter.email == authentication.name")
    public FeedbackResponse create(Long issueId, @NotNull @Valid FeedbackRequest request,
                                   User reporter) {
        WaterIssue issue = issueService.getIssue(issueId);
        if (!reporter.getId().equals(issue.getReporter().getId())) {
            throw new ForbiddenOperationException(
                    "Only the reporting user can submit feedback");
        }
        if (!"RESOLVED".equals(issue.getStatus())) {
            throw new ConflictException(
                    "Feedback can only be submitted for a resolved issue");
        }
        if (feedbackRepo.existsByIssueIdAndReporterId(issueId, reporter.getId())) {
            throw new ConflictException(
                    "Feedback has already been submitted for this issue");
        }

        Feedback feedback = new Feedback();
        feedback.setIssue(issue);
        feedback.setReporter(reporter);
        feedback.setRating(request.getRating());
        feedback.setComment(request.getComment() == null
                ? null
                : request.getComment().trim());
        feedback = feedbackRepo.save(feedback);

        FeedbackResponse response = new FeedbackResponse();
        response.setId(feedback.getId());
        response.setIssueId(issueId);
        response.setReporterId(reporter.getId());
        response.setRating(feedback.getRating());
        response.setComment(feedback.getComment());
        response.setCreatedAt(feedback.getCreatedAt());
        response.setUpdatedAt(feedback.getUpdatedAt());
        return response;
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('REPORTER') and #reporter.email == authentication.name")
    public FeedbackResponse mine(Long issueId, User reporter) {
        issueService.detail(issueId, reporter);
        return feedbackRepo.findByIssueIdAndReporterId(issueId, reporter.getId()).map(feedback -> {
            FeedbackResponse response = new FeedbackResponse();
            response.setId(feedback.getId());
            response.setIssueId(issueId);
            response.setReporterId(reporter.getId());
            response.setRating(feedback.getRating());
            response.setComment(feedback.getComment());
            response.setCreatedAt(feedback.getCreatedAt());
            response.setUpdatedAt(feedback.getUpdatedAt());
            return response;
        }).orElse(null);
    }
}
