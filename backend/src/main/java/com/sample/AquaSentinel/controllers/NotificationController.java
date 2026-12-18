package com.sample.AquaSentinel.controllers;

import java.util.Map;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.sample.AquaSentinel.DTO.Response.NotificationResponse;
import com.sample.AquaSentinel.DTO.Response.PageResponse;
import com.sample.AquaSentinel.services.CurrentUserService;
import com.sample.AquaSentinel.services.NotificationService;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notifications;
    private final CurrentUserService current;

    public NotificationController(NotificationService notifications, CurrentUserService current) {
        this.notifications = notifications;
        this.current = current;
    }

    @GetMapping
    public PageResponse<NotificationResponse> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication authentication) {
        return notifications.listMine(current.requireUser(authentication), page, size);
    }

    @GetMapping("/unread-count")
    public Map<String, Long> unreadCount(Authentication authentication) {
        return Map.of("unreadCount", notifications.unreadCount(current.requireUser(authentication)));
    }

    @PatchMapping("/{id}/read")
    public NotificationResponse markRead(@PathVariable Long id, Authentication authentication) {
        return notifications.markRead(id, current.requireUser(authentication));
    }

    @PatchMapping("/read-all")
    public Map<String, Integer> markAllRead(Authentication authentication) {
        return Map.of("updated", notifications.markAllRead(current.requireUser(authentication)));
    }
}
