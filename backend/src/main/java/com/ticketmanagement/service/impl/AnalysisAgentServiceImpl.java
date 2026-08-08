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
        if (Boolean.TRUE.equals(ticket.getForceCreate())) {
            requestBody.put("force_create", true);
        }

        try {
            log.info("[AnalysisAgent] Calling AI service at {}", url);
            ResponseEntity<TicketAnalysisResponse> response = restTemplate.postForEntity(
                    url, requestBody, TicketAnalysisResponse.class);

            TicketAnalysisResponse body = response.getBody();
            if (body == null) return;

            // ── Knowledge Agent result (FIRST PRIORITY) ────────────────────────
            // If knowledgeMatch is true the AI service found a known solution
            // with similarity >= 0.80 and skipped classification + duplicate check.
            // We signal TicketServiceImpl to NOT persist the ticket by setting
            // knowledgeSolution on the transient entity (non-persisted field).
            if (Boolean.TRUE.equals(body.getKnowledgeMatch())) {
                log.info("[AnalysisAgent] Knowledge match found (docId={}, similarity={}). " +
                                "Ticket creation will be suppressed — returning existing solution.",
                        body.getKnowledgeDocId(), body.getKnowledgeSimilarity());
                // Store the knowledge solution text in the transient field so the
                // caller (TicketServiceImpl) can surface it to the user.
                ticket.setKnowledgeSolution(body.getKnowledgeText());
                ticket.setKnowledgeSimilarity(body.getKnowledgeSimilarity());
                ticket.setKnowledgeDocId(body.getKnowledgeDocId());
                // createTicketNeeded == false — TicketServiceImpl will check this
                ticket.setCreateTicketNeeded(false);
                return; // ← Do NOT apply classification or duplicate fields
            }

            // ── Analysis Agent result (only reached when no knowledge match) ───
            ticket.setCreateTicketNeeded(true);

            if (body.getCategory() != null) {
                try {
                    ticket.setCategory(Category.valueOf(body.getCategory().toUpperCase()));
                } catch (IllegalArgumentException e) {
                    log.warn("Invalid Category enum received: {}", body.getCategory());
                }
            }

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

            if (Boolean.TRUE.equals(body.getNeedsHumanReview())
                    || (body.getClassificationConfidence() != null && body.getClassificationConfidence() < 0.60)) {
                ticket.setNeedsHumanReview(true);
            }

            log.info("[AnalysisAgent] Analysis Complete: Category={}, Priority={}, Confidence={}, " +
                            "Duplicate={}, PossibleDup={}, NeedsReview={}",
                    ticket.getCategory(), ticket.getPriority(), ticket.getClassificationConfidence(),
                    ticket.getIsDuplicate(), ticket.getPossibleDuplicateOfTicketId(),
                    ticket.getNeedsHumanReview());

        } catch (Exception e) {
            log.error("[AnalysisAgent] Failed to analyze ticket via AI Service: {}", e.getMessage());
            // Failsafe: allow ticket creation to proceed with defaults on AI outage
            if (ticket.getIsDuplicate() == null) ticket.setIsDuplicate(false);
            ticket.setCreateTicketNeeded(true);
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

