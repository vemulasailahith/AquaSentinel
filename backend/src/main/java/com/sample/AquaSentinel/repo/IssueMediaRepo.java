package com.sample.AquaSentinel.repo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sample.AquaSentinel.models.IssueMedia;

public interface IssueMediaRepo extends JpaRepository<IssueMedia, Long> {
    List<IssueMedia> findByIssueIdOrderByUploadedAtAscIdAsc(Long issueId);
}
