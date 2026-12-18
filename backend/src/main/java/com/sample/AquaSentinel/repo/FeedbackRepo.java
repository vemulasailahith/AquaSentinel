package com.sample.AquaSentinel.repo;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sample.AquaSentinel.models.Feedback;

public interface FeedbackRepo extends JpaRepository<Feedback, Long> {

    boolean existsByIssueIdAndReporterId(Long issueId, Long reporterId);

    Optional<Feedback> findByIssueIdAndReporterId(Long issueId, Long reporterId);
}
