package com.sample.AquaSentinel.services;

import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.AquaSentinel.DTO.Response.NotificationResponse;
import com.sample.AquaSentinel.DTO.Response.PageResponse;
import com.sample.AquaSentinel.Enums.Role;
import com.sample.AquaSentinel.models.Notification;
import com.sample.AquaSentinel.models.User;
import com.sample.AquaSentinel.models.WaterIssue;
import com.sample.AquaSentinel.models.WorkOrder;
import com.sample.AquaSentinel.repo.NotificationRepo;
import com.sample.AquaSentinel.repo.UserRepo;
import com.sample.AquaSentinel.repo.WaterIssueRepo;
import com.sample.AquaSentinel.repo.WorkOrderRepo;

@Service
public class NotificationService {

    private final NotificationRepo notifications;
    private final UserRepo users;
    private final WaterIssueRepo issues;
    private final WorkOrderRepo workOrders;

    public NotificationService(NotificationRepo notifications,
                               UserRepo users,
                               WaterIssueRepo issues,
                               WorkOrderRepo workOrders) {
        this.notifications = notifications;
        this.users = users;
        this.issues = issues;
        this.workOrders = workOrders;
    }

    @Transactional
    @PreAuthorize("isAuthenticated() and #user.email == authentication.name")
    public PageResponse<NotificationResponse> listMine(User user, int page, int size) {
        IssueService.pageRequest(page, size);
        if (user.getRole() == Role.COORDINATOR) {
            ensureOverdueAlerts(user);
        }
        return PageResponse.from(notifications
                .findByRecipientIdOrderByCreatedAtDescIdDesc(user.getId(), PageRequest.of(page, size))
                .map(this::toResponse));
    }

    @Transactional
    @PreAuthorize("isAuthenticated() and #user.email == authentication.name")
    public long unreadCount(User user) {
        if (user.getRole() == Role.COORDINATOR) {
            ensureOverdueAlerts(user);
        }
        return notifications.countByRecipientIdAndReadAtIsNull(user.getId());
    }

    @Transactional
    @PreAuthorize("isAuthenticated() and #user.email == authentication.name")
    public NotificationResponse markRead(Long id, User user) {
        WorkflowRules.requirePositiveId(id);
        Notification notification = notifications.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification " + id + " was not found"));
        if (!notification.getRecipient().getId().equals(user.getId())) {
            throw new ForbiddenOperationException("You cannot update another user's notification");
        }
        if (notification.getReadAt() == null) {
            notification.setReadAt(LocalDateTime.now());
            notification = notifications.save(notification);
        }
        return toResponse(notification);
    }

    @Transactional
    @PreAuthorize("isAuthenticated() and #user.email == authentication.name")
    public int markAllRead(User user) {
        List<Notification> unread = notifications.findByRecipientIdAndReadAtIsNull(user.getId());
        if (unread.isEmpty()) {
            return 0;
        }
        LocalDateTime now = LocalDateTime.now();
        for (Notification item : unread) {
            item.setReadAt(now);
        }
        notifications.saveAll(unread);
        return unread.size();
    }

    public void notifyUser(User recipient, WaterIssue issue, String type, String title, String message) {
        if (recipient == null) return;
        Notification item = new Notification();
        item.setRecipient(recipient);
        item.setIssue(issue);
        item.setType(type);
        item.setTitle(title);
        item.setMessage(message);
        notifications.save(item);
    }

    public void notifyCoordinators(WaterIssue issue, String type, String title, String message) {
        for (User coordinator : users.findByRole(Role.COORDINATOR)) {
            notifyUser(coordinator, issue, type, title, message);
        }
    }

    public void notifyIssueStakeholders(WaterIssue issue, String type, String title, String message) {
        Set<Long> seen = new LinkedHashSet<>();
        if (issue.getReporter() != null && seen.add(issue.getReporter().getId())) {
            notifyUser(issue.getReporter(), issue, type, title, message);
        }
        for (WaterIssue duplicate : issues.findByDuplicateOfIssueId(issue.getId())) {
            if (duplicate.getReporter() != null && seen.add(duplicate.getReporter().getId())) {
                notifyUser(duplicate.getReporter(), duplicate, type, title,
                        message + " (canonical report AQ-" + String.format("%04d", issue.getId()) + ")");
            }
        }
    }

    private void ensureOverdueAlerts(User coordinator) {
        LocalDateTime now = LocalDateTime.now();
        for (WorkOrder overdue : workOrders.findByStatusNotAndDueAtBefore("RESOLVED", now)) {
            WaterIssue issue = overdue.getIssue();
            if (!notifications.existsByRecipientIdAndIssueIdAndTypeAndReadAtIsNull(
                    coordinator.getId(), issue.getId(), "OVERDUE_ALERT")) {
                String ref = "AQ-" + String.format("%04d", issue.getId());
                String priorityLabel = issue.getPriority() == null ? "Standard" : issue.getPriority();
                notifyUser(coordinator, issue, "OVERDUE_ALERT",
                        priorityLabel + " repair overdue (" + ref + ")",
                        "Work order WO-" + String.format("%04d", overdue.getId())
                                + " exceeded its target completion date.");
            }
        }
        LocalDateTime staleCutoff = now.minusHours(24);
        for (WaterIssue openUrgent : issues.findByPriorityInAndStatusInAndCreatedAtBefore(
                List.of("CRITICAL", "HIGH"), List.of("OPEN", "REOPENED"), staleCutoff)) {
            if (!notifications.existsByRecipientIdAndIssueIdAndTypeAndReadAtIsNull(
                    coordinator.getId(), openUrgent.getId(), "HIGH_PRIORITY_OVERDUE")) {
                String ref = "AQ-" + String.format("%04d", openUrgent.getId());
                notifyUser(coordinator, openUrgent, "HIGH_PRIORITY_OVERDUE",
                        openUrgent.getPriority() + " report awaiting dispatch (" + ref + ")",
                        "High-priority report " + ref + " has remained unassigned past the 24h target response window.");
            }
        }
    }

    private NotificationResponse toResponse(Notification item) {
        return new NotificationResponse(
                item.getId(),
                item.getIssue() == null ? null : item.getIssue().getId(),
                item.getTitle(),
                item.getMessage(),
                item.getType(),
                item.getReadAt(),
                item.getCreatedAt());
    }
}
