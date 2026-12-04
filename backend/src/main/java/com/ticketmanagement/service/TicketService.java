package com.ticketmanagement.service;

import com.ticketmanagement.dto.TicketCreateRequest;
import com.ticketmanagement.dto.TicketDto;
import com.ticketmanagement.entity.Status;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface TicketService {
    TicketDto createTicket(TicketCreateRequest request);

    Page<TicketDto> getAllTickets(Pageable pageable);

    Page<TicketDto> getMyTickets(Pageable pageable);

    TicketDto getTicketById(Long id);

    TicketDto assignTicket(Long id, Long assignedToId);

    TicketDto updateTicketStatus(Long id, Status status);

    TicketDto addResolutionNotes(Long id, String notes);

    TicketDto resolveDuplicateReview(Long id, Boolean confirmed);

    TicketDto linkToMasterTicket(Long id, Long masterTicketId);

    com.ticketmanagement.dto.ResolutionResultDto resolveTicket(Long ticketId);

    TicketDto runRouting(Long ticketId);

    void deleteTicket(Long id);
}
