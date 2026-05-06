package com.insurance.backend.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.Map;

public class AIResponse {
    
    @JsonProperty("raw_text")
    private String rawText;
    
    @JsonProperty("extracted_data")
    private Map<String, Object> extractedData;

    @JsonProperty("confidence_score")
    private Double confidenceScore;

    public String getRawText() {
        return rawText;
    }

    public void setRawText(String rawText) {
        this.rawText = rawText;
    }

    public Map<String, Object> getExtractedData() {
        return extractedData;
    }

    public void setExtractedData(Map<String, Object> extractedData) {
        this.extractedData = extractedData;
    }

    public Double getConfidenceScore() {
        return confidenceScore;
    }

    public void setConfidenceScore(Double confidenceScore) {
        this.confidenceScore = confidenceScore;
    }
}
