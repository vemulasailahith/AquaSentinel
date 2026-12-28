package com.sample.AquaSentinel.repo;


import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.sample.AquaSentinel.models.ReportAssignment;
import com.sample.AquaSentinel.models.User;

@Repository
public interface ReportAssignmentRepo
        extends JpaRepository<ReportAssignment, Long> {

    List<ReportAssignment> findByTechnician(User technician);

    Optional<ReportAssignment> findByReportId(Long reportId);

}
