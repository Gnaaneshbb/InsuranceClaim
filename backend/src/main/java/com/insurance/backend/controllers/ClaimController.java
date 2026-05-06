package com.insurance.backend.controllers;

import com.insurance.backend.models.Claim;
import com.insurance.backend.models.ExtractedData;
import com.insurance.backend.services.ClaimService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.List;
import java.util.ArrayList;

@RestController
@CrossOrigin(origins = "*")
@RequestMapping("/claims")
public class ClaimController {

    @Autowired
    private ClaimService claimService;

    // 1. POST /upload -> upload document
    @PostMapping("/upload")
    public ResponseEntity<?> uploadDocument(@RequestParam("file") MultipartFile file) {
        try {
            Claim savedClaim = claimService.uploadDocument(file);
            Map<String, Object> response = new HashMap<>();
            response.put("id", savedClaim.getId());
            response.put("status", savedClaim.getStatus());
            response.put("message", "Document uploaded successfully");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error uploading document: " + e.getMessage());
        }
    }

    // 2. POST /process/{id} -> process claim
    @PostMapping("/process/{id}")
    public ResponseEntity<?> processClaim(@PathVariable UUID id) {
        try {
            Claim processedClaim = claimService.processClaim(id);
            Map<String, Object> response = new HashMap<>();
            response.put("id", processedClaim.getId());
            response.put("status", processedClaim.getStatus());
            response.put("message", "Claim processed successfully");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error processing claim: " + e.getMessage());
        }
    }

    // 3. GET /status/{id} -> get result
    @GetMapping("/status/{id}")
    public ResponseEntity<?> getClaimStatus(@PathVariable UUID id) {
        Optional<Claim> claimOpt = claimService.getClaimStatus(id);
        
        if (claimOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Claim claim = claimOpt.get();
        Optional<ExtractedData> extractedDataOpt = claimService.getExtractedData(id);

        Map<String, Object> response = new HashMap<>();
        response.put("id", claim.getId());
        response.put("status", claim.getStatus());
        response.put("created_at", claim.getCreatedAt());
        response.put("raw_text", claim.getRawText());
        
        if (extractedDataOpt.isPresent()) {
            response.put("extracted_data", extractedDataOpt.get().getData());
        } else {
            response.put("extracted_data", null);
        }

        return ResponseEntity.ok(response);
    }

    // 4. GET /claims -> list all claims
    @GetMapping("")
    public ResponseEntity<List<Map<String, Object>>> getAllClaims() {
        List<Map<String, Object>> result = new ArrayList<>();
        List<Claim> claims = claimService.getAllClaims();
        
        for (Claim claim : claims) {
            Map<String, Object> map = new HashMap<>();
            map.put("id", claim.getId());
            map.put("status", claim.getStatus());
            map.put("created_at", claim.getCreatedAt());
            
            Optional<ExtractedData> data = claimService.getExtractedData(claim.getId());
            if (data.isPresent()) {
                map.put("extracted_data", data.get().getData());
            } else {
                map.put("extracted_data", null);
            }
            result.add(map);
        }
        return ResponseEntity.ok(result);
    }

    // 5. GET /analytics -> get system analytics
    @GetMapping("/analytics")
    public ResponseEntity<Map<String, Object>> getAnalytics() {
        return ResponseEntity.ok(claimService.getAnalytics());
    }
}
