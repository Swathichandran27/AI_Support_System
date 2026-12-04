package com.ticketmanagement.service;

import com.ticketmanagement.dto.ResolutionContext;
import com.ticketmanagement.dto.ResolutionResultDto;
import com.ticketmanagement.dto.RoutingContextRequest;
import com.ticketmanagement.dto.RoutingConfirmationDto;
import com.ticketmanagement.dto.RoutingResultDto;
import com.ticketmanagement.entity.Ticket;

public interface AIAssistanceService {
    // Hooks for AI Integration
    void predictCategoryAndPriority(Ticket ticket);
    void indexTicket(Ticket ticket);
    String suggestResolution(Ticket ticket);
    ResolutionResultDto resolveTicket(ResolutionContext context);
    RoutingResultDto routeTicket(RoutingContextRequest request);
    RoutingConfirmationDto notifyRouting(RoutingResultDto routingResult);
}

