package com.sample.AquaSentinel.controllers;

import java.time.LocalDate;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

import com.sample.AquaSentinel.DTO.Request.ResolutionRequest;
import com.sample.AquaSentinel.DTO.Request.WorkOrderStatusRequest;
import com.sample.AquaSentinel.DTO.Response.ResolutionResponse;
import com.sample.AquaSentinel.DTO.Response.WorkOrderResponse;
import com.sample.AquaSentinel.DTO.Response.PageResponse;
import com.sample.AquaSentinel.Enums.Role;
import com.sample.AquaSentinel.models.User;
import com.sample.AquaSentinel.services.CurrentUserService;
import com.sample.AquaSentinel.services.WorkOrderService;

@RestController
@RequestMapping("/api/work-orders")
public class WorkOrderController {

    private final WorkOrderService workOrderService;
    private final CurrentUserService currentUserService;

    public WorkOrderController(WorkOrderService workOrderService,
                               CurrentUserService currentUserService) {
        this.workOrderService = workOrderService;
        this.currentUserService = currentUserService;
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<WorkOrderResponse> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody WorkOrderStatusRequest request,
            Authentication authentication) {
        User technician = currentUserService.requireUser(authentication);
        currentUserService.requireRole(technician, Role.TECHNICIAN);
        return ResponseEntity.ok(
                workOrderService.updateStatus(id, request, technician));
    }

    @GetMapping("/mine")
    public PageResponse<WorkOrderResponse> myWorkOrders(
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
        User technician = currentUserService.requireUser(authentication);
        currentUserService.requireRole(technician, Role.TECHNICIAN);
        String effectiveSearch = (search != null && !search.isBlank()) ? search : query;
        return workOrderService.listMine(technician, status, area, category, from, to, effectiveSearch, page, size);
    }

    @GetMapping("/{id}")
    public WorkOrderResponse detail(@PathVariable Long id, Authentication authentication) {
        return workOrderService.detail(id, currentUserService.requireUser(authentication));
    }

    @PostMapping("/{id}/resolution")
    public ResponseEntity<ResolutionResponse> resolve(
            @PathVariable Long id,
            @Valid @RequestBody ResolutionRequest request,
            Authentication authentication) {
        User technician = currentUserService.requireUser(authentication);
        currentUserService.requireRole(technician, Role.TECHNICIAN);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(workOrderService.resolve(id, request, technician));
    }
}
