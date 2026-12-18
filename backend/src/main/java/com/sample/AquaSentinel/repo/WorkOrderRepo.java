package com.sample.AquaSentinel.repo;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.sample.AquaSentinel.models.User;
import com.sample.AquaSentinel.models.WorkOrder;

public interface WorkOrderRepo extends JpaRepository<WorkOrder, Long> {

    Page<WorkOrder> findByTechnicianId(Long technicianId, Pageable pageable);

    @Query("""
            select w from WorkOrder w join w.issue i
            where w.technician.id = :technicianId
              and (:status is null or w.status = :status)
              and (:area is null or lower(coalesce(i.address, '')) like lower(concat('%', :area, '%')))
              and (:category is null or i.category = :category)
              and (:fromDate is null or i.createdAt >= :fromDate)
              and (:toDate is null or i.createdAt < :toDate)
              and (:search is null
                   or lower(coalesce(i.address, '')) like lower(concat('%', :search, '%'))
                   or lower(coalesce(i.description, '')) like lower(concat('%', :search, '%'))
                   or lower(coalesce(i.category, '')) like lower(concat('%', :search, '%'))
                   or cast(w.id as string) = :search
                   or cast(i.id as string) = :search)
            order by w.id desc
            """)
    Page<WorkOrder> searchMineFiltered(
            @Param("technicianId") Long technicianId,
            @Param("status") String status,
            @Param("area") String area,
            @Param("category") String category,
            @Param("fromDate") LocalDateTime fromDate,
            @Param("toDate") LocalDateTime toDate,
            @Param("search") String search,
            Pageable pageable);

    Optional<WorkOrder> findByIssueId(Long issueId);

    List<WorkOrder> findByStatusNotAndDueAtBefore(String status, LocalDateTime dueAt);

    long countByStatus(String status);

    long countByTechnician(User technician);

    long countByTechnicianIdAndStatus(Long technicianId, String status);

    long countByTechnicianIdAndStatusNotAndDueAtBefore(Long technicianId, String status, LocalDateTime dueAt);

    long countByStatusNotAndDueAtBefore(String status, LocalDateTime dueAt);
}
