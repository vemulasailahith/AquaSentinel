package com.sample.AquaSentinel.repo;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sample.AquaSentinel.models.IssueEvent;

public interface IssueEventRepo extends JpaRepository<IssueEvent, Long> {

    Optional<IssueEvent> findFirstByIssueIdAndNewStatusOrderByCreatedAtAsc(
            Long issueId, String newStatus);
}
