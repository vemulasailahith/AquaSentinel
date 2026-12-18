package com.sample.AquaSentinel.repo;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sample.AquaSentinel.models.Resolution;

public interface ResolutionRepo extends JpaRepository<Resolution, Long> {

    boolean existsByWorkOrderId(Long workOrderId);
}
