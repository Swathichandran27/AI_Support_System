package com.ticketmanagement.service.impl;

import com.ticketmanagement.entity.Ticket;
import com.ticketmanagement.service.AIAssistanceService;
import org.springframework.stereotype.Service;

@Service
public class NoOpAIAssistanceServiceImpl implements AIAssistanceService {

    @Override
    public void predictCategoryAndPriority(Ticket ticket) {
        // AI Integration Hook: In the future, this method will call an AI model
        // to predict or refine category and priority based on ticket description.
    }

    @Override
    public void indexTicket(Ticket ticket) {
        // No-op
    }

    @Override
    public String suggestResolution(Ticket ticket) {
        // AI Integration Hook: In the future, this method will call an AI model
        // to provide a resolution suggestion.
        return "AI Suggestion not yet available.";
    }

    @Override
    public com.ticketmanagement.dto.ResolutionResultDto resolveTicket(com.ticketmanagement.dto.ResolutionContext context) {
        return com.ticketmanagement.dto.ResolutionResultDto.builder()
                .ticketId(context != null ? context.getTicketId() : null)
                .decision("REQUIRES_HUMAN_REVIEW")
                .riskLevel("UNKNOWN")
                .automationAllowed(false)
                .requiresApproval(true)
                .status("HUMAN_REVIEW_REQUIRED")
                .reason("NoOp AI Assistance Service enabled.")
                .build();
    }
}
