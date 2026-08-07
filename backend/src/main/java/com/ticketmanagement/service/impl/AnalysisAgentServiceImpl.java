package com.ticketmanagement.service.impl;

import com.ticketmanagement.dto.TicketAnalysisResponse;
import com.ticketmanagement.entity.Category;
import com.ticketmanagement.entity.Priority;
import com.ticketmanagement.entity.Ticket;
import com.ticketmanagement.service.AIAssistanceService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Primary;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.Map;

@Slf4j
@Service
@Primary
@RequiredArgsConstructor
public class AnalysisAgentServiceImpl implements AIAssistanceService {

    private final RestTemplate restTemplate;

    @Value("${ai.service.url:http://127.0.0.1:8000}")
    private String aiServiceUrl;

    @Override
    public void predictCategoryAndPriority(Ticket ticket) {
        String url = aiServiceUrl + "/analyzeTicket";

        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("title", ticket.getTitle());
        requestBody.put("description", ticket.getDescription());
        if (ticket.getId() != null) {
            requestBody.put("ticket_id", String.valueOf(ticket.getId()));
        }

        try {
            log.info("[AnalysisAgent] Calling AI service at {}", url);
            ResponseEntity<TicketAnalysisResponse> response = restTemplate.postForEntity(
                    url, requestBody, TicketAnalysisResponse.class);

            TicketAnalysisResponse body = response.getBody();
            if (body != null) {
                // Update Category if predicted by LLM
                if (body.getCategory() != null) {
                    try {
                        ticket.setCategory(Category.valueOf(body.getCategory().toUpperCase()));
                    } catch (IllegalArgumentException e) {
                        log.warn("Invalid Category enum received: {}", body.getCategory());
                    }
                }

                // Update Priority if predicted by LLM
                if (body.getPriority() != null) {
                    try {
                        ticket.setPriority(Priority.valueOf(body.getPriority().toUpperCase()));
                    } catch (IllegalArgumentException e) {
                        log.warn("Invalid Priority enum received: {}", body.getPriority());
                    }
                }

                ticket.setSubcategory(body.getSubcategory());
                ticket.setIsDuplicate(Boolean.TRUE.equals(body.getIsDuplicate()));
                ticket.setDuplicateOfTicketId(body.getDuplicateTicketId());
                ticket.setPossibleDuplicateOfTicketId(body.getPossibleDuplicateOfTicketId());
                ticket.setDuplicateReasoning(body.getDuplicateReasoning());
                ticket.setClassificationConfidence(body.getClassificationConfidence());

                if (Boolean.TRUE.equals(body.getNeedsHumanReview()) || (body.getClassificationConfidence() != null && body.getClassificationConfidence() < 0.60)) {
                    ticket.setNeedsHumanReview(true);
                }

                log.info("[AnalysisAgent] Ticket Analysis Complete: Category={}, Priority={}, Confidence={}, Duplicate={}, PossibleDup={}, NeedsReview={}",
                        ticket.getCategory(), ticket.getPriority(), ticket.getClassificationConfidence(), ticket.getIsDuplicate(),
                        ticket.getPossibleDuplicateOfTicketId(), ticket.getNeedsHumanReview());
            }
        } catch (Exception e) {
            log.error("[AnalysisAgent] Failed to analyze ticket via AI Service: {}", e.getMessage());
            // Fallbacks if AI service is unavailable
            if (ticket.getIsDuplicate() == null) {
                ticket.setIsDuplicate(false);
            }
        }
    }

    @Override
    public void indexTicket(Ticket ticket) {
        if (ticket.getId() == null) return;
        String url = aiServiceUrl + "/indexTicket";
        Map<String, Object> requestBody = Map.of(
                "ticket_id", String.valueOf(ticket.getId()),
                "title", ticket.getTitle(),
                "description", ticket.getDescription()
        );
        try {
            restTemplate.postForEntity(url, requestBody, Map.class);
            log.info("[AnalysisAgent] Indexed Ticket #{} into ChromaDB tickets_collection", ticket.getId());
        } catch (Exception e) {
            log.error("[AnalysisAgent] Failed to index ticket #{}: {}", ticket.getId(), e.getMessage());
        }
    }

    @Override
    public String suggestResolution(Ticket ticket) {
        return "Resolution recommendation service will be processed by Agent 4 (Resolution Agent).";
    }
}
