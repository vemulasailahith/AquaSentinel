package com.sample.AquaSentinel.services;

import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.AquaSentinel.DTO.Request.ResolutionRequest;
import com.sample.AquaSentinel.DTO.Request.WorkOrderStatusRequest;
import com.sample.AquaSentinel.DTO.Response.ResolutionResponse;
import com.sample.AquaSentinel.DTO.Response.WorkOrderResponse;
import com.sample.AquaSentinel.DTO.Response.PageResponse;
import com.sample.AquaSentinel.Enums.Role;
import com.sample.AquaSentinel.models.IssueEvent;
import com.sample.AquaSentinel.models.Resolution;
import com.sample.AquaSentinel.models.User;
import com.sample.AquaSentinel.models.WaterIssue;
import com.sample.AquaSentinel.models.WorkOrder;
import com.sample.AquaSentinel.repo.IssueEventRepo;
import com.sample.AquaSentinel.repo.ResolutionRepo;
import com.sample.AquaSentinel.repo.WaterIssueRepo;
import com.sample.AquaSentinel.repo.WorkOrderRepo;

@Service
public class WorkOrderService {

    private static final String RESOLVED = "RESOLVED";

    private final WorkOrderRepo workOrderRepo;
    private final ResolutionRepo resolutionRepo;
    private final IssueEventRepo eventRepo;
    private final WaterIssueRepo issueRepo;
    private final IssueService issueService;

    public WorkOrderService(WorkOrderRepo workOrderRepo,
                            ResolutionRepo resolutionRepo,
                            IssueEventRepo eventRepo,
                            WaterIssueRepo issueRepo,
                            IssueService issueService) {
        this.workOrderRepo = workOrderRepo;
        this.resolutionRepo = resolutionRepo;
        this.eventRepo = eventRepo;
        this.issueRepo = issueRepo;
        this.issueService = issueService;
    }

    @Transactional
    public WorkOrderResponse updateStatus(Long workOrderId,
                                          WorkOrderStatusRequest request,
                                          User technician) {
        WorkOrder workOrder = getWorkOrder(workOrderId);
        requireAssignedTechnician(workOrder, technician);

        String requestedStatus = request.getStatus().trim().toUpperCase(Locale.ROOT);
        String currentStatus = workOrder.getStatus();
        if (!allowedTransition(currentStatus, requestedStatus)) {
            throw new ConflictException(
                    "Invalid work-order status transition from "
                            + currentStatus + " to " + requestedStatus);
        }

        workOrder.setStatus(requestedStatus);
        workOrder = workOrderRepo.save(workOrder);

        WaterIssue issue = workOrder.getIssue();
        String oldIssueStatus = issue.getStatus();
        issue.setStatus(requestedStatus);
        issueRepo.save(issue);
        appendEvent(issue, technician, oldIssueStatus, requestedStatus,
                request.getNote());
        return issueService.toWorkOrderResponse(workOrder);
    }

    @Transactional(readOnly = true)
    public PageResponse<WorkOrderResponse> listMine(User technician, int page, int size) {
        return PageResponse.from(workOrderRepo.findByTechnicianId(technician.getId(),
                IssueService.pageRequest(page, size)).map(issueService::toWorkOrderResponse));
    }

    @Transactional(readOnly = true)
    public WorkOrderResponse detail(Long workOrderId, User viewer) {
        WorkOrder workOrder = getWorkOrder(workOrderId);
        if (viewer.getRole() != Role.COORDINATOR) {
            if (viewer.getRole() != Role.TECHNICIAN) {
                throw new ForbiddenOperationException("You cannot access this work order");
            }
            requireAssignedTechnician(workOrder, viewer);
        }
        return issueService.toWorkOrderResponse(workOrder);
    }

    @Transactional
    public ResolutionResponse resolve(Long workOrderId,
                                      ResolutionRequest request,
                                      User technician) {
        WorkOrder workOrder = getWorkOrder(workOrderId);
        requireAssignedTechnician(workOrder, technician);

        if (RESOLVED.equals(workOrder.getStatus())
                || resolutionRepo.existsByWorkOrderId(workOrderId)) {
            throw new ConflictException("This work order is already resolved");
        }
        if (!Set.of("ACCEPTED", "INSPECTING", "IN_PROGRESS")
                .contains(workOrder.getStatus())) {
            throw new UnprocessableEntityException(
                    "The work order must be accepted before it can be resolved");
        }
        if (request.getRepairNotes() == null
                || request.getRepairNotes().isBlank()
                || request.getEvidenceUrl() == null
                || request.getEvidenceUrl().isBlank()) {
            throw new UnprocessableEntityException(
                    "Repair notes and evidence URL are required");
        }

        LocalDateTime resolvedAt = request.getResolvedAt() == null
                ? LocalDateTime.now()
                : request.getResolvedAt();

        Resolution resolution = new Resolution();
        resolution.setWorkOrder(workOrder);
        resolution.setRepairNotes(request.getRepairNotes().trim());
        resolution.setResolvedAt(resolvedAt);
        resolution.setEvidenceUrl(request.getEvidenceUrl().trim());
        resolution = resolutionRepo.save(resolution);

        workOrder.setResolution(resolution);
        workOrder.setStatus(RESOLVED);
        workOrderRepo.save(workOrder);

        WaterIssue issue = workOrder.getIssue();
        String oldIssueStatus = issue.getStatus();
        issue.setStatus(RESOLVED);
        issueRepo.save(issue);
        appendEvent(issue, technician, oldIssueStatus, RESOLVED,
                "Repair completed");

        ResolutionResponse response = new ResolutionResponse();
        response.setId(resolution.getId());
        response.setWorkOrderId(workOrderId);
        response.setRepairNotes(resolution.getRepairNotes());
        response.setResolvedAt(resolution.getResolvedAt());
        response.setEvidenceUrl(resolution.getEvidenceUrl());
        return response;
    }

    private WorkOrder getWorkOrder(Long workOrderId) {
        return workOrderRepo.findById(workOrderId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Work order " + workOrderId + " was not found"));
    }

    private void requireAssignedTechnician(WorkOrder workOrder, User technician) {
        if (workOrder.getTechnician() == null
                || !workOrder.getTechnician().getId().equals(technician.getId())) {
            throw new ForbiddenOperationException(
                    "Only the assigned technician can update this work order");
        }
    }

    private boolean allowedTransition(String current, String requested) {
        if (current == null || requested == null) {
            return false;
        }
        if (RESOLVED.equals(current)) {
            return false;
        }
        if (current.equals(requested)) {
            return true;
        }
        return switch (current) {
            case "ASSIGNED" -> Set.of("ACCEPTED").contains(requested);
            case "ACCEPTED" -> Set.of("INSPECTING", "IN_PROGRESS").contains(requested);
            case "INSPECTING" -> Set.of("IN_PROGRESS").contains(requested);
            case "IN_PROGRESS" -> Set.of("IN_PROGRESS").contains(requested);
            default -> false;
        };
    }

    private void appendEvent(WaterIssue issue, User actor,
                             String oldStatus, String newStatus, String note) {
        IssueEvent event = new IssueEvent();
        event.setIssue(issue);
        event.setActor(actor);
        event.setOldStatus(oldStatus);
        event.setNewStatus(newStatus);
        event.setNote(note == null || note.isBlank() ? "Work order updated" : note.trim());
        eventRepo.save(event);
    }
}
