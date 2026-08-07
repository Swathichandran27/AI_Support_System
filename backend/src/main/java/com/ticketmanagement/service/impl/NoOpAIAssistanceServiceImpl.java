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
}
