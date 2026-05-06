package com.insurance.backend.services;

import com.insurance.backend.dto.AIResponse;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;

@Service
public class AIServiceClient {

    private final RestTemplate restTemplate;
    private final String AI_SERVICE_URL = "http://localhost:8000/extract";

    public AIServiceClient() {
        this.restTemplate = new RestTemplate();
    }

    public AIResponse extractClaimData(byte[] fileBytes, String filename) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);

        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", new ByteArrayResource(fileBytes) {
            @Override
            public String getFilename() {
                return filename != null ? filename : "document.pdf";
            }
        });

        HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);

        ResponseEntity<AIResponse> response = restTemplate.postForEntity(
                AI_SERVICE_URL, requestEntity, AIResponse.class);

        return response.getBody();
    }
}
