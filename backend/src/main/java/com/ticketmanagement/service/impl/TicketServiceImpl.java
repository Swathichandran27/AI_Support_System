package com.ticketmanagement.service.impl;

import com.ticketmanagement.dto.TicketCreateRequest;
import com.ticketmanagement.dto.TicketDto;
import com.ticketmanagement.entity.Status;
import com.ticketmanagement.entity.Ticket;
import com.ticketmanagement.entity.TicketHistory;
import com.ticketmanagement.entity.User;
import com.ticketmanagement.exception.ResourceNotFoundException;
import com.ticketmanagement.mapper.DtoMapper;
import com.ticketmanagement.repository.TicketHistoryRepository;
import com.ticketmanagement.repository.TicketRepository;
import com.ticketmanagement.repository.UserRepository;
import com.ticketmanagement.service.AIAssistanceService;
import com.ticketmanagement.service.TicketService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class TicketServiceImpl implements TicketService {

    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;
    private final TicketHistoryRepository ticketHistoryRepository;
    private final DtoMapper dtoMapper;
    private final AIAssistanceService aiAssistanceService;

    private User getAuthenticatedUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));
    }

    @Override
    @Transactional
    public TicketDto createTicket(TicketCreateRequest request) {
        User currentUser = getAuthenticatedUser();

        Ticket ticket = Ticket.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .category(request.getCategory())
                .priority(request.getPriority())
                .status(Status.OPEN)
                .createdBy(currentUser)
                .attachmentUrl(request.getAttachmentUrl())
                .build();

        // Hook for future AI processing (e.g., auto-categorization)
        aiAssistanceService.predictCategoryAndPriority(ticket);

        ticket = ticketRepository.save(ticket);
        logHistory(ticket, "Ticket Created", currentUser);

        return dtoMapper.toTicketDto(ticket);
    }

    @Override
    public Page<TicketDto> getAllTickets(Pageable pageable) {
        return ticketRepository.findAll(pageable).map(dtoMapper::toTicketDto);
    }

    @Override
    public Page<TicketDto> getMyTickets(Pageable pageable) {
        User currentUser = getAuthenticatedUser();
        return ticketRepository.findByCreatedBy(currentUser, pageable).map(dtoMapper::toTicketDto);
    }

    @Override
    public TicketDto getTicketById(Long id) {
        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));

        User currentUser = getAuthenticatedUser();
        if (currentUser.getRole().name().equals("EMPLOYEE")
                && !ticket.getCreatedBy().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("You can only view your own tickets");
        }

        return dtoMapper.toTicketDto(ticket);
    }

    @Override
    @Transactional
    public TicketDto assignTicket(Long id, Long assignedToId) {
        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));
        User assignedTo = userRepository.findById(assignedToId)
                .orElseThrow(() -> new ResourceNotFoundException("Support engineer not found"));

        ticket.setAssignedTo(assignedTo);
        ticket.setStatus(Status.ASSIGNED);

        ticket = ticketRepository.save(ticket);
        logHistory(ticket, "Assigned to " + assignedTo.getName(), getAuthenticatedUser());

        return dtoMapper.toTicketDto(ticket);
    }

    @Override
    @Transactional
    public TicketDto updateTicketStatus(Long id, Status status) {
        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));

        ticket.setStatus(status);
        ticket = ticketRepository.save(ticket);
        logHistory(ticket, "Status updated to " + status.name(), getAuthenticatedUser());

        return dtoMapper.toTicketDto(ticket);
    }

    @Override
    @Transactional
    public TicketDto addResolutionNotes(Long id, String notes) {
        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));

        ticket.setResolutionNotes(notes);
        ticket.setStatus(Status.RESOLVED);
        ticket = ticketRepository.save(ticket);
        logHistory(ticket, "Resolution notes added and marked as RESOLVED", getAuthenticatedUser());

        return dtoMapper.toTicketDto(ticket);
    }

    @Override
    @Transactional
    public void deleteTicket(Long id) {
        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));
        
        User currentUser = getAuthenticatedUser();
        // Allow deletion if the user is the creator OR if the user is SUPPORT/ADMIN
        if (currentUser.getRole().name().equals("EMPLOYEE") && !ticket.getCreatedBy().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("You can only delete your own tickets");
        }
        
        // Delete associated history first to avoid foreign key constraints
        ticketHistoryRepository.deleteByTicket(ticket);
        ticketRepository.delete(ticket);
    }

    private void logHistory(Ticket ticket, String action, User user) {
        TicketHistory history = TicketHistory.builder()
                .ticket(ticket)
                .action(action)
                .performedBy(user)
                .build();
        ticketHistoryRepository.save(history);
    }
}
