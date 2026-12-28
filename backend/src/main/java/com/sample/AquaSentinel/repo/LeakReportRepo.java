
package com.sample.AquaSentinel.repo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.sample.AquaSentinel.Enums.ReportStatus;
import com.sample.AquaSentinel.models.LeakReport;
import com.sample.AquaSentinel.models.User;

@Repository
public interface LeakReportRepo extends JpaRepository<LeakReport, Long> {

    List<LeakReport> findByReporter(User reporter);

    List<LeakReport> findByStatus(ReportStatus status);

    long countByStatus(ReportStatus status);
}
