package com.sample.AquaSentinel.repo;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.sample.AquaSentinel.models.Notification;

public interface NotificationRepo extends JpaRepository<Notification, Long> {

    Page<Notification> findByRecipientIdOrderByCreatedAtDescIdDesc(Long recipientId, Pageable pageable);

    long countByRecipientIdAndReadAtIsNull(Long recipientId);

    List<Notification> findByRecipientIdAndReadAtIsNull(Long recipientId);

    boolean existsByRecipientIdAndIssueIdAndTypeAndReadAtIsNull(Long recipientId, Long issueId, String type);
}
