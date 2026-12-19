package com.sample.AquaSentinel.services;

import java.time.LocalDateTime;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.transaction.annotation.Transactional;

import com.sample.AquaSentinel.DTO.Request.AssignmentRequest;
import com.sample.AquaSentinel.DTO.Request.CreateIssueRequest;
import com.sample.AquaSentinel.DTO.Request.TriageIssueRequest;
import com.sample.AquaSentinel.DTO.Response.IssueResponse;
import com.sample.AquaSentinel.DTO.Response.IssueEventResponse;
import com.sample.AquaSentinel.DTO.Response.ResolutionResponse;
import com.sample.AquaSentinel.DTO.Response.PageResponse;
import com.sample.AquaSentinel.DTO.Response.WorkOrderResponse;
import com.sample.AquaSentinel.Enums.Role;
import com.sample.AquaSentinel.models.IssueEvent;
import com.sample.AquaSentinel.models.User;
import com.sample.AquaSentinel.models.WaterIssue;
import com.sample.AquaSentinel.models.WorkOrder;
import com.sample.AquaSentinel.repo.IssueEventRepo;
import com.sample.AquaSentinel.repo.UserRepo;
import com.sample.AquaSentinel.repo.WaterIssueRepo;
import com.sample.AquaSentinel.repo.WorkOrderRepo;

@Service
@Validated
public class IssueService {

    private static final String OPEN = "OPEN";
    private static final String ASSIGNED = "ASSIGNED";
    private static final String DUPLICATE = "DUPLICATE";
    private static final String RESOLVED = "RESOLVED";

    private final WaterIssueRepo issueRepo;
    private final WorkOrderRepo workOrderRepo;
    private final IssueEventRepo eventRepo;
    private final UserRepo userRepo;

    public IssueService(WaterIssueRepo issueRepo,
                        WorkOrderRepo workOrderRepo,
                        IssueEventRepo eventRepo,
                        UserRepo userRepo) {
        this.issueRepo = issueRepo;
        this.workOrderRepo = workOrderRepo;
        this.eventRepo = eventRepo;
        this.userRepo = userRepo;
    }

    @Transactional
    @PreAuthorize("hasRole('REPORTER') and #reporter.email == authentication.name")
    public IssueResponse create(@NotNull @Valid CreateIssueRequest request, User reporter) {
        boolean hasCoordinates = request.getLatitude() != null
                && request.getLongitude() != null;
        boolean hasAddress = request.getAddress() != null
                && !request.getAddress().isBlank();
        if (!hasCoordinates && !hasAddress) {
            throw new BadRequestException(
                    "An address or a latitude/longitude pair is required");
        }
        if ((request.getLatitude() == null) != (request.getLongitude() == null)) {
            throw new BadRequestException(
                    "Latitude and longitude must be supplied together");
        }

        WaterIssue issue = new WaterIssue();
        issue.setReporter(reporter);
        issue.setCategory(WorkflowRules.value(request.getCategory(), WorkflowRules.Category.class, "Category"));
        issue.setDescription(request.getDescription().trim());
        issue.setLatitude(request.getLatitude());
        issue.setLongitude(request.getLongitude());
        issue.setAddress(trimToNull(request.getAddress()));
        issue.setObservedAt(request.getObservedAt() == null
                ? LocalDateTime.now()
                : request.getObservedAt());
        issue.setStatus(OPEN);

        issue = issueRepo.save(issue);
        appendEvent(issue, reporter, null, OPEN, "Issue reported");
        return toResponse(issue);
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('REPORTER') and #reporter.email == authentication.name")
    public PageResponse<IssueResponse> listMine(User reporter, int page, int size) {
        return PageResponse.from(issueRepo.findByReporterId(reporter.getId(),
                pageRequest(page, size)).map(this::toResponse));
    }

    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated() and #viewer.email == authentication.name")
    public IssueResponse detail(Long issueId, User viewer) {
        WaterIssue issue = getIssue(issueId);
        requireIssueAccess(issue, viewer);
        return toResponse(issue);
    }

    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated() and #viewer.email == authentication.name")
    public PageResponse<IssueEventResponse> history(Long issueId, User viewer, int page, int size) {
        WaterIssue issue = getIssue(issueId);
        requireIssueAccess(issue, viewer);
        pageRequest(page, size);
        return PageResponse.from(eventRepo.findByIssueId(issueId,
                PageRequest.of(page, size, Sort.by("createdAt", "id"))).map(event ->
                new IssueEventResponse(event.getId(),
                        event.getActor() == null ? null : event.getActor().getId(),
                        event.getOldStatus(), event.getNewStatus(), event.getNote(), event.getCreatedAt())));
    }

    private void requireIssueAccess(WaterIssue issue, User viewer) {
        boolean allowed = viewer.getRole() == Role.COORDINATOR
                || (viewer.getRole() == Role.REPORTER
                    && viewer.getId().equals(issue.getReporter().getId()))
                || (viewer.getRole() == Role.TECHNICIAN && issue.getWorkOrder() != null
                    && viewer.getId().equals(issue.getWorkOrder().getTechnician().getId()));
        if (!allowed) {
            throw new ForbiddenOperationException("You cannot access this issue");
        }
    }

    static PageRequest pageRequest(int page, int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new BadRequestException("Page must be zero or greater and size must be between 1 and 100");
        }
        return PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "id"));
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('COORDINATOR')")
    public PageResponse<IssueResponse> search(String status, String area,
                                              int page, int size) {
        PageRequest pagination = pageRequest(page, size);

        String normalizedStatus = trimToNull(status);
        if (normalizedStatus != null) {
            normalizedStatus = WorkflowRules.value(normalizedStatus, WorkflowRules.IssueStatus.class, "Status");
        }

        Page<WaterIssue> result = issueRepo.search(
                normalizedStatus,
                trimToNull(area),
                pagination);

        return new PageResponse<>(
                result.map(this::toResponse).getContent(),
                result.getNumber(),
                result.getSize(),
                result.getTotalElements(),
                result.getTotalPages(),
                result.isFirst(),
                result.isLast());
    }

    @Transactional
    @PreAuthorize("hasRole('COORDINATOR') and #coordinator.email == authentication.name")
    public IssueResponse triage(Long issueId, @NotNull @Valid TriageIssueRequest request,
                                User coordinator) {
        WaterIssue issue = getIssue(issueId);
        if (RESOLVED.equals(issue.getStatus()) || DUPLICATE.equals(issue.getStatus())) {
            throw new ConflictException("A resolved or duplicate issue cannot be triaged");
        }
        String priority = trimToNull(request.getPriority());
        Long duplicateIssueId = request.getDuplicateIssueId();

        if (priority == null && duplicateIssueId == null) {
            throw new BadRequestException(
                    "Priority or duplicateIssueId is required");
        }

        if (priority != null) {
            issue.setPriority(WorkflowRules.value(priority, WorkflowRules.Priority.class, "Priority"));
        }

        if (duplicateIssueId != null) {
            if (workOrderRepo.findByIssueId(issueId).isPresent()) {
                throw new ConflictException("An issue with a work order cannot be marked as duplicate");
            }
            if (issueRepo.existsByDuplicateOfIssueId(issueId)) {
                throw new ConflictException("An issue referenced by duplicates must remain canonical");
            }
            if (issueId.equals(duplicateIssueId)) {
                throw new ConflictException("An issue cannot duplicate itself");
            }

            WaterIssue canonical = getIssue(duplicateIssueId);
            if (DUPLICATE.equals(canonical.getStatus())) {
                throw new ConflictException(
                        "A duplicate issue cannot be used as the canonical issue");
            }
            issue.setDuplicateOfIssue(canonical);
            String oldStatus = issue.getStatus();
            issue.setStatus(DUPLICATE);
            issue = issueRepo.save(issue);
            appendEvent(issue, coordinator, oldStatus, DUPLICATE,
                    "Linked as a duplicate of issue " + canonical.getId());
        } else {
            issue = issueRepo.save(issue);
            appendEvent(issue, coordinator, issue.getStatus(), issue.getStatus(),
                    "Issue priority updated");
        }

        return toResponse(issue);
    }

    @Transactional
    @PreAuthorize("hasRole('COORDINATOR') and #coordinator.email == authentication.name")
    public WorkOrderResponse assign(Long issueId, @NotNull @Valid AssignmentRequest request,
                                    User coordinator) {
        WaterIssue issue = getIssue(issueId);
        if (!OPEN.equals(issue.getStatus())) {
            throw new ConflictException("Only an open issue can receive a work order");
        }
        if (workOrderRepo.findByIssueId(issueId).isPresent()) {
            throw new ConflictException("This issue already has a work order");
        }

        User technician = userRepo.findById(request.getTechnicianId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Technician was not found"));
        if (technician.getRole() != Role.TECHNICIAN) {
            throw new ForbiddenOperationException(
                    "The selected user is not a technician");
        }

        WorkOrder workOrder = new WorkOrder();
        workOrder.setIssue(issue);
        workOrder.setTechnician(technician);
        workOrder.setAssignedBy(coordinator);
        workOrder.setDueAt(request.getDueAt());
        workOrder.setStatus(ASSIGNED);
        workOrder = workOrderRepo.save(workOrder);

        String oldStatus = issue.getStatus();
        issue.setStatus(ASSIGNED);
        issue.setWorkOrder(workOrder);
        issueRepo.save(issue);
        appendEvent(issue, coordinator, oldStatus, ASSIGNED,
                "Work order assigned to technician " + technician.getId());

        return toWorkOrderResponse(workOrder);
    }

    public WaterIssue getIssue(Long issueId) {
        WorkflowRules.requirePositiveId(issueId);
        return issueRepo.findById(issueId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Issue " + issueId + " was not found"));
    }

    public IssueResponse toResponse(WaterIssue issue) {
        IssueResponse response = new IssueResponse();
        response.setId(issue.getId());
        response.setReporterId(issue.getReporter().getId());
        response.setCategory(issue.getCategory());
        response.setDescription(issue.getDescription());
        response.setLatitude(issue.getLatitude());
        response.setLongitude(issue.getLongitude());
        response.setAddress(issue.getAddress());
        response.setPriority(issue.getPriority());
        response.setStatus(issue.getStatus());
        response.setObservedAt(issue.getObservedAt());
        response.setDuplicateOfIssueId(issue.getDuplicateOfIssue() == null
                ? null
                : issue.getDuplicateOfIssue().getId());
        response.setCanonicalStatus(issue.getDuplicateOfIssue() == null
                ? null : issue.getDuplicateOfIssue().getStatus());
        if (issue.getWorkOrder() != null) {
            response.setWorkOrderId(issue.getWorkOrder().getId());
            var resolution = issue.getWorkOrder().getResolution();
            if (resolution != null) {
                var details = new ResolutionResponse();
                details.setId(resolution.getId());
                details.setWorkOrderId(issue.getWorkOrder().getId());
                details.setRepairNotes(resolution.getRepairNotes());
                details.setResolvedAt(resolution.getResolvedAt());
                details.setEvidenceUrl(resolution.getEvidenceUrl());
                response.setResolution(details);
            }
        }
        return response;
    }

    public WorkOrderResponse toWorkOrderResponse(WorkOrder workOrder) {
        WorkOrderResponse response = new WorkOrderResponse();
        response.setId(workOrder.getId());
        response.setIssueId(workOrder.getIssue().getId());
        response.setTechnicianId(workOrder.getTechnician().getId());
        response.setAssignedById(workOrder.getAssignedBy().getId());
        response.setDueAt(workOrder.getDueAt());
        response.setStatus(workOrder.getStatus());
        response.setResolutionId(workOrder.getResolution() == null
                ? null
                : workOrder.getResolution().getId());
        return response;
    }

    private void appendEvent(WaterIssue issue, User actor,
                             String oldStatus, String newStatus, String note) {
        IssueEvent event = new IssueEvent();
        event.setIssue(issue);
        event.setActor(actor);
        event.setOldStatus(oldStatus);
        event.setNewStatus(newStatus);
        event.setNote(note);
        eventRepo.save(event);
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
