package com.ticketmanagement.service.impl;

import com.ticketmanagement.dto.ResolutionContext;
import com.ticketmanagement.dto.ResolutionResultDto;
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
    public ResolutionResultDto resolveTicket(ResolutionContext context) {
        String url = aiServiceUrl + "/resolveTicket";
        try {
            log.info("[AnalysisAgent] Calling Resolution Agent at {}", url);
            ResponseEntity<ResolutionResultDto> response = restTemplate.postForEntity(
                    url, context, ResolutionResultDto.class);
            ResolutionResultDto result = response.getBody();
            if (result != null) {
                log.info("[AnalysisAgent] Resolution Agent response for ticket #{}: decision={}, riskLevel={}, status={}",
                        result.getTicketId(), result.getDecision(), result.getRiskLevel(), result.getStatus());
            }
            return result;
        } catch (Exception e) {
            log.error("[AnalysisAgent] Failed to call Resolution Agent at {}: {}", url, e.getMessage());
            return ResolutionResultDto.builder()
                    .ticketId(context != null ? context.getTicketId() : null)
                    .decision("REQUIRES_HUMAN_REVIEW")
                    .riskLevel("UNKNOWN")
                    .automationAllowed(false)
                    .requiresApproval(true)
                    .status("HUMAN_REVIEW_REQUIRED")
                    .reason("AI Resolution Service is currently unavailable. Please assign this ticket to a support engineer.")
                    .error("AI Service unavailable: " + e.getMessage())
                    .build();
        }
    }

    @Override
    public com.ticketmanagement.dto.RoutingResultDto routeTicket(com.ticketmanagement.dto.RoutingContextRequest request) {
        String url = aiServiceUrl + "/routeTicket";
        try {
            log.info("[AnalysisAgent] Calling Routing Agent at {}", url);
            ResponseEntity<com.ticketmanagement.dto.RoutingResultDto> response = restTemplate.postForEntity(
                    url, request, com.ticketmanagement.dto.RoutingResultDto.class);
            com.ticketmanagement.dto.RoutingResultDto result = response.getBody();
            if (result != null) {
                log.info("[AnalysisAgent] Routing Agent response for ticket #{}: decision={}, team={}, status={}",
                        result.getTicketId(), result.getRoutingDecision(), result.getAssignedTeam(), result.getAssignmentStatus());
            }
            return result;
        } catch (Exception e) {
            log.error("[AnalysisAgent] Failed to call Routing Agent at {}: {}", url, e.getMessage());
            return com.ticketmanagement.dto.RoutingResultDto.builder()
                    .ticketId(request != null ? request.getTicketId() : null)
                    .assignedTeam("General IT Support")
                    .routingDecision("ROUTING_FAILED")
                    .assignmentStatus("NOT_ASSIGNED")
                    .requiresEscalation(false)
                    .reason("AI Routing Service unavailable: " + e.getMessage())
                    .build();
        }
    }

    @Override
    public com.ticketmanagement.dto.RoutingConfirmationDto notifyRouting(com.ticketmanagement.dto.RoutingResultDto routingResult) {
        String url = aiServiceUrl + "/notifyRouting";
        try {
            log.info("[AnalysisAgent] Calling Notification Service at {}", url);
            ResponseEntity<com.ticketmanagement.dto.RoutingConfirmationDto> response = restTemplate.postForEntity(
                    url, routingResult, com.ticketmanagement.dto.RoutingConfirmationDto.class);
            return response.getBody();
        } catch (Exception e) {
            log.error("[AnalysisAgent] Failed to call Notification Service at {}: {}", url, e.getMessage());
            return com.ticketmanagement.dto.RoutingConfirmationDto.builder()
                    .ticketId(routingResult != null ? routingResult.getTicketId() : null)
                    .routingConfirmation(java.util.Map.of("status", "NOT_ASSIGNED"))
                    .notification(java.util.Map.of("notificationStatus", "NOT_SENT"))
                    .build();
        }
    }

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
            if (Boolean.TRUE.equals(body.getKnowledgeMatch()) && !Boolean.TRUE.equals(ticket.getForceCreate())) {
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

            // ── Analysis Agent result (reached when no knowledge match or forceCreate=true) ───
            ticket.setCreateTicketNeeded(true);
            ticket.setKnowledgeSolution(body.getKnowledgeText());
            ticket.setKnowledgeSimilarity(body.getKnowledgeSimilarity());
            ticket.setKnowledgeDocId(body.getKnowledgeDocId());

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

            log.info("[AnalysisAgent] Analysis completed for ticket: {}", ticket.getId() != null ? ticket.getId() : "NEW");
            log.info("[AnalysisAgent] Category: {}", ticket.getCategory() != null ? formatEnumString(ticket.getCategory().name()) : "Other");
            log.info("[AnalysisAgent] Priority: {}", ticket.getPriority() != null ? formatEnumString(ticket.getPriority().name()) : "Medium");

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

    private String formatEnumString(String str) {
        if (str == null || str.isEmpty()) return str;
        return str.substring(0, 1).toUpperCase() + str.substring(1).toLowerCase();
    }
}

