package com.ticketmanagement.service;

import com.ticketmanagement.entity.Ticket;

public interface AIAssistanceService {
    // Hooks for future AI Integration
    void predictCategoryAndPriority(Ticket ticket);
    String suggestResolution(Ticket ticket);
}
