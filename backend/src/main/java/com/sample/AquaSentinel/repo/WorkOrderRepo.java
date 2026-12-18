package com.sample.AquaSentinel.repo;

import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sample.AquaSentinel.models.User;
import com.sample.AquaSentinel.models.WorkOrder;

public interface WorkOrderRepo extends JpaRepository<WorkOrder, Long> {

    Page<WorkOrder> findByTechnicianId(Long technicianId, Pageable pageable);

    Optional<WorkOrder> findByIssueId(Long issueId);

    long countByStatus(String status);

    long countByTechnician(User technician);
}
