package com.insurance.backend.repositories;

import com.insurance.backend.models.ExtractedData;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

@Repository
public interface ExtractedDataRepository extends JpaRepository<ExtractedData, UUID> {
    Optional<ExtractedData> findByClaimId(UUID claimId);

    @Query(value = "SELECT COUNT(*) FROM extracted_data e " +
           "WHERE e.data->>'policy_number' = :policyNumber " +
           "AND e.data->>'date' = :date " +
           "AND (e.data->>'amount')::numeric = :amount " +
           "AND e.claim_id != CAST(:excludeClaimId AS uuid)", nativeQuery = true)
    int countDuplicateClaims(@Param("policyNumber") String policyNumber,
                             @Param("date") String date,
                             @Param("amount") double amount,
                             @Param("excludeClaimId") UUID excludeClaimId);
}
