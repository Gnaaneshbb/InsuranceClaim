package com.insurance.backend.services;

import com.insurance.backend.dto.AIResponse;
import com.insurance.backend.models.Claim;
import com.insurance.backend.models.ExtractedData;
import com.insurance.backend.repositories.ClaimRepository;
import com.insurance.backend.repositories.ExtractedDataRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
public class ClaimService {

    @Autowired
    private ClaimRepository claimRepository;

    @Autowired
    private ExtractedDataRepository extractedDataRepository;

    @Autowired
    private AIServiceClient aiServiceClient;

    @PersistenceContext
    private EntityManager entityManager;

    private final String UPLOAD_DIR = "uploads/";
    private final double REJECT_THRESHOLD = 5000.0; // Configurable in properties ideally

    public ClaimService() {
        try {
            Files.createDirectories(Paths.get(UPLOAD_DIR));
        } catch (IOException e) {
            throw new RuntimeException("Could not create upload directory!");
        }
    }

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void initDatabase() {
        try {
            // Optimize JSONB queries in PostgreSQL
            entityManager.createNativeQuery("CREATE INDEX IF NOT EXISTS idx_extracted_data_gin ON extracted_data USING GIN (data)").executeUpdate();
            entityManager.createNativeQuery("CREATE INDEX IF NOT EXISTS idx_extracted_data_amount ON extracted_data (((data->>'amount')::numeric))").executeUpdate();
            entityManager.createNativeQuery("CREATE INDEX IF NOT EXISTS idx_extracted_data_policy ON extracted_data ((data->>'policy_number'))").executeUpdate();
        } catch (Exception e) {
            // Ignore if DB dialect doesn't support it or syntax fails in non-PG env
            System.out.println("Could not create PostgreSQL specific JSONB indexes: " + e.getMessage());
        }
    }

    public Claim uploadDocument(MultipartFile file) throws IOException {
        String filename = UUID.randomUUID().toString() + "_" + file.getOriginalFilename();
        Path targetLocation = Paths.get(UPLOAD_DIR).resolve(filename);
        Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);

        Claim claim = new Claim();
        claim.setDocumentPath(targetLocation.toString());
        claim.setStatus("PENDING");
        return claimRepository.save(claim);
    }

    @Transactional
    public Claim processClaim(UUID id) throws IOException {
        Claim claim = claimRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Claim not found"));

        if (!"PENDING".equals(claim.getStatus())) {
            throw new RuntimeException("Claim is already processed");
        }

        Path filePath = Paths.get(claim.getDocumentPath());
        if (!Files.exists(filePath)) {
            throw new RuntimeException("Document file not found");
        }

        // Fake a MultipartFile for the rest template using MockMultipartFile or custom implementation
        // For simplicity, we assume AIServiceClient can take a byte array or we read it here.
        // Let's create a custom logic inside AIServiceClient or just pass the bytes here.
        // I will change AIServiceClient temporarily to accept file bytes and name to avoid spring-test dependency.
        
        byte[] fileBytes = Files.readAllBytes(filePath);
        String filename = filePath.getFileName().toString();

        // 1. Call AI Service
        AIResponse aiResponse = aiServiceClient.extractClaimData(fileBytes, filename);

        // 2. Update Claim
        claim.setRawText(aiResponse.getRawText());

        // 3. Save Extracted Data
        ExtractedData data = new ExtractedData();
        data.setClaim(claim);
        
        Map<String, Object> extractedDataMap = aiResponse.getExtractedData();
        if (extractedDataMap != null) {
            extractedDataMap.put("confidence_score", aiResponse.getConfidenceScore());
        }
        data.setData(extractedDataMap);
        
        extractedDataRepository.save(data);

        // 4. Apply Business Logic & Fraud Detection
        String newStatus = applyBusinessLogic(claim.getId(), extractedDataMap);
        claim.setStatus(newStatus);
        
        // Save the updated extracted data with validation logs (if any)
        data.setData(extractedDataMap);
        extractedDataRepository.save(data);

        return claimRepository.save(claim);
    }

    private String applyBusinessLogic(UUID claimId, Map<String, Object> data) {
        if (data == null || data.isEmpty()) {
            data.put("validation_log", "Missing all extracted data fields.");
            return "REVIEW"; 
        }

        boolean hasName = data.get("name") != null && !data.get("name").toString().isEmpty();
        boolean hasPolicy = data.get("policy_number") != null && !data.get("policy_number").toString().isEmpty();
        boolean hasAmount = data.get("amount") != null;
        boolean hasDate = data.get("date") != null && !data.get("date").toString().isEmpty();

        // 1. Fraud Detection: Duplicate Check
        if (hasPolicy && hasDate && hasAmount) {
            try {
                double amount = Double.parseDouble(data.get("amount").toString());
                int duplicateCount = extractedDataRepository.countDuplicateClaims(
                        data.get("policy_number").toString(),
                        data.get("date").toString(),
                        amount,
                        claimId
                );
                
                if (duplicateCount > 0) {
                    data.put("validation_log", "FRAUD ALERT: Duplicate claim detected for this policy, amount, and date.");
                    return "REVIEW"; 
                }
            } catch (Exception e) {
                // Ignore parse errors here, handled below
            }
        }

        if (!hasName || !hasPolicy || !hasAmount || !hasDate) {
            data.put("validation_log", "Missing one or more required fields.");
            return "REVIEW"; 
        }

        // 2. Amount Threshold Check (Fraud/Risk)
        try {
            double amount = Double.parseDouble(data.get("amount").toString());
            if (amount > 100000.0) {
                data.put("validation_log", "FRAUD ALERT: Abnormally high claim amount exceeds $100k limit.");
                return "REVIEW"; 
            }
            if (amount > REJECT_THRESHOLD) {
                data.put("validation_log", "Claim amount exceeds standard auto-approval threshold.");
                return "REJECTED";
            }
        } catch (NumberFormatException e) {
            data.put("validation_log", "Unparseable amount.");
            return "REVIEW"; 
        }

        data.put("validation_log", "All checks passed.");
        return "APPROVED"; 
    }

    public Optional<Claim> getClaimStatus(UUID id) {
        return claimRepository.findById(id);
    }
    
    public Optional<ExtractedData> getExtractedData(UUID claimId) {
        return extractedDataRepository.findByClaimId(claimId);
    }
    
    public java.util.List<Claim> getAllClaims() {
        return claimRepository.findAll();
    }
    
    public Map<String, Object> getAnalytics() {
        long total = claimRepository.count();
        long approved = claimRepository.findAll().stream().filter(c -> "APPROVED".equals(c.getStatus())).count();
        long rejected = claimRepository.findAll().stream().filter(c -> "REJECTED".equals(c.getStatus())).count();
        long review = claimRepository.findAll().stream().filter(c -> "REVIEW".equals(c.getStatus())).count();
        
        Map<String, Object> stats = new java.util.HashMap<>();
        stats.put("total_claims", total);
        stats.put("approval_rate", total == 0 ? 0 : Math.round(((double) approved / total) * 100));
        stats.put("rejection_rate", total == 0 ? 0 : Math.round(((double) rejected / total) * 100));
        stats.put("review_rate", total == 0 ? 0 : Math.round(((double) review / total) * 100));
        return stats;
    }
}
