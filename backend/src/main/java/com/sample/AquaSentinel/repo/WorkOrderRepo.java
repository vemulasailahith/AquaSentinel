package com.sample.AquaSentinel.repo;

import java.util.Optional;
import java.util.List;
import java.time.LocalDateTime;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sample.AquaSentinel.models.User;
import com.sample.AquaSentinel.models.WorkOrder;

public interface WorkOrderRepo extends JpaRepository<WorkOrder, Long> {

    Page<WorkOrder> findByTechnicianId(Long technicianId, Pageable pageable);

    Optional<WorkOrder> findByIssueId(Long issueId);

    List<WorkOrder> findByStatusNotAndDueAtBefore(String status, LocalDateTime dueAt);

    long countByStatus(String status);

    long countByTechnician(User technician);

    long countByTechnicianIdAndStatus(Long technicianId, String status);

    long countByTechnicianIdAndStatusNotAndDueAtBefore(Long technicianId, String status, LocalDateTime dueAt);

    long countByStatusNotAndDueAtBefore(String status, LocalDateTime dueAt);
}
