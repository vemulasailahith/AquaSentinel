package com.sample.AquaSentinel.repo;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.sample.AquaSentinel.models.WaterIssue;

public interface WaterIssueRepo extends JpaRepository<WaterIssue, Long> {

    Page<WaterIssue> findByReporterId(Long reporterId, Pageable pageable);

    List<WaterIssue> findByDuplicateOfIssueId(Long issueId);

    boolean existsByDuplicateOfIssueId(Long issueId);

    List<WaterIssue> findByPriorityInAndStatusInAndCreatedAtBefore(
            Collection<String> priorities,
            Collection<String> statuses,
            LocalDateTime before);

    @Query("""
            select i from WaterIssue i
            where (:status is null or i.status = :status)
              and (:area is null or lower(coalesce(i.address, '')) like lower(concat('%', :area, '%')))
              and (:category is null or i.category = :category)
              and (:fromDate is null or i.createdAt >= :fromDate)
              and (:toDate is null or i.createdAt < :toDate)
              and (:search is null
                   or lower(coalesce(i.address, '')) like lower(concat('%', :search, '%'))
                   or lower(coalesce(i.description, '')) like lower(concat('%', :search, '%'))
                   or lower(coalesce(i.category, '')) like lower(concat('%', :search, '%'))
                   or cast(i.id as string) = :search)
            order by i.id desc
            """)
    Page<WaterIssue> searchFiltered(
            @Param("status") String status,
            @Param("area") String area,
            @Param("category") String category,
            @Param("fromDate") LocalDateTime fromDate,
            @Param("toDate") LocalDateTime toDate,
            @Param("search") String search,
            Pageable pageable);

    @Query("""
            select i from WaterIssue i
            where (:status is null or i.status = :status)
              and (:area is null or lower(coalesce(i.address, '')) like lower(concat('%', :area, '%')))
              and (:category is null or i.category = :category)
              and (:fromDate is null or i.createdAt >= :fromDate)
              and (:toDate is null or i.createdAt < :toDate)
              and (:search is null
                   or lower(coalesce(i.address, '')) like lower(concat('%', :search, '%'))
                   or lower(coalesce(i.description, '')) like lower(concat('%', :search, '%'))
                   or lower(coalesce(i.category, '')) like lower(concat('%', :search, '%'))
                   or cast(i.id as string) = :search)
            order by i.id desc
            """)
    List<WaterIssue> findFiltered(
            @Param("status") String status,
            @Param("area") String area,
            @Param("category") String category,
            @Param("fromDate") LocalDateTime fromDate,
            @Param("toDate") LocalDateTime toDate,
            @Param("search") String search);

    @Query("""
            select i from WaterIssue i
            where i.reporter.id = :reporterId
              and (:status is null or i.status = :status)
              and (:area is null or lower(coalesce(i.address, '')) like lower(concat('%', :area, '%')))
              and (:category is null or i.category = :category)
              and (:fromDate is null or i.createdAt >= :fromDate)
              and (:toDate is null or i.createdAt < :toDate)
              and (:search is null
                   or lower(coalesce(i.address, '')) like lower(concat('%', :search, '%'))
                   or lower(coalesce(i.description, '')) like lower(concat('%', :search, '%'))
                   or lower(coalesce(i.category, '')) like lower(concat('%', :search, '%'))
                   or cast(i.id as string) = :search)
            order by i.id desc
            """)
    Page<WaterIssue> searchMineFiltered(
            @Param("reporterId") Long reporterId,
            @Param("status") String status,
            @Param("area") String area,
            @Param("category") String category,
            @Param("fromDate") LocalDateTime fromDate,
            @Param("toDate") LocalDateTime toDate,
            @Param("search") String search,
            Pageable pageable);

    long countByStatus(String status);

    long countByPriorityAndStatusNotIn(String priority, Collection<String> statuses);

    long countByReporterId(Long reporterId);

    long countByReporterIdAndStatus(Long reporterId, String status);
}
