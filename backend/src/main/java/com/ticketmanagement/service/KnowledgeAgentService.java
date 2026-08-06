package com.ticketmanagement.service;

import com.ticketmanagement.ai.entity.KnowledgeBase;
import com.ticketmanagement.ai.repository.KnowledgeBaseRepository;
import com.ticketmanagement.dto.SimilarIssueResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class KnowledgeAgentService {

    private final RestTemplate restTemplate;
    private final KnowledgeBaseRepository knowledgeBaseRepository;

    @Value("${ai.service.url:http://127.0.0.1:8000}")
    private String aiServiceUrl;

    public List<SimilarIssueResponse> findSimilarIssues(String text) {
        String url = aiServiceUrl + "/searchKnowledge";

        List<Map<String, Object>> similarItems;
        try {
            // Call Python AI Service
            ResponseEntity<List> response = restTemplate.postForEntity(url, Map.of("text", text), List.class);
            similarItems = response.getBody();
        } catch (Exception e) {
            // If Python AI service is unavailable, log and return empty list gracefully
            System.err.println("[KnowledgeAgent] Could not reach AI service at " + url + ": " + e.getMessage());
            return new ArrayList<>();
        }

        if (similarItems == null || similarItems.isEmpty()) {
            return new ArrayList<>();
        }

        List<Long> docIds = new ArrayList<>();
        for (Map<String, Object> item : similarItems) {
            docIds.add(Long.valueOf(item.get("doc_id").toString()));
        }

        List<KnowledgeBase> knowledgeBases = knowledgeBaseRepository.findAllByIdIn(docIds);
        Map<Long, KnowledgeBase> kbMap = knowledgeBases.stream()
                .collect(Collectors.toMap(KnowledgeBase::getId, kb -> kb));

        List<SimilarIssueResponse> responses = new ArrayList<>();
        for (Map<String, Object> item : similarItems) {
            Long docId = Long.valueOf(item.get("doc_id").toString());
            Double similarity = Double.valueOf(item.get("similarity").toString());

            if (kbMap.containsKey(docId)) {
                KnowledgeBase kb = kbMap.get(docId);
                responses.add(SimilarIssueResponse.builder()
                        .id(kb.getId())
                        .issue(kb.getIssue())
                        .description(kb.getDescription())
                        .resolution(kb.getResolution())
                        .similarityScore(similarity)
                        .build());
            }
        }

        return responses;
    }
}
