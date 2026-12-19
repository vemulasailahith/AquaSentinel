package com.sample.AquaSentinel.repo;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.sample.AquaSentinel.models.WaterIssue;

public interface WaterIssueRepo extends JpaRepository<WaterIssue, Long> {

    Page<WaterIssue> findByReporterId(Long reporterId, Pageable pageable);

    List<WaterIssue> findByDuplicateOfIssueId(Long issueId);

    List<WaterIssue> findByPriorityInAndStatusInAndCreatedAtBefore(
            Collection<String> priorities, Collection<String> statuses, LocalDateTime before);

    boolean existsByDuplicateOfIssueId(Long issueId);

    @Query("""
            select i from WaterIssue i
            where (:status is null or i.status = :status)
              and (:area is null or lower(coalesce(i.address, '')) like lower(concat('%', :area, '%')))
            order by i.id desc
            """)
    Page<WaterIssue> search(
            @Param("status") String status,
            @Param("area") String area,
            Pageable pageable);

    long countByStatus(String status);

    long countByPriorityAndStatusNotIn(String priority, java.util.Collection<String> statuses);

    long countByReporterId(Long reporterId);

    long countByReporterIdAndStatus(Long reporterId, String status);
}
