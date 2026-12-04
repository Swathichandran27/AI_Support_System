package com.ticketmanagement.service.impl;

import com.ticketmanagement.dto.TicketCommentDto;
import com.ticketmanagement.dto.TicketCommentRequest;
import com.ticketmanagement.entity.Role;
import com.ticketmanagement.entity.Ticket;
import com.ticketmanagement.entity.TicketComment;
import com.ticketmanagement.entity.User;
import com.ticketmanagement.exception.ResourceNotFoundException;
import com.ticketmanagement.repository.TicketCommentRepository;
import com.ticketmanagement.repository.TicketRepository;
import com.ticketmanagement.repository.UserRepository;
import com.ticketmanagement.service.TicketCommentService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TicketCommentServiceImpl implements TicketCommentService {

    private final TicketCommentRepository commentRepository;
    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional(readOnly = true)
    public List<TicketCommentDto> getCommentsForTicket(Long ticketId) {
        User currentUser = getCurrentUser();
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found with id: " + ticketId));

        validateUserAccess(ticket, currentUser);

        List<TicketComment> comments = commentRepository.findByTicketIdOrderByCreatedAtAsc(ticketId);
        return comments.stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public TicketCommentDto addComment(Long ticketId, TicketCommentRequest request) {
        String messageText = request.getEffectiveMessage();
        if (messageText.isEmpty()) {
            throw new IllegalArgumentException("Comment message cannot be empty");
        }

        User currentUser = getCurrentUser();
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found with id: " + ticketId));

        validateUserAccess(ticket, currentUser);

        TicketComment comment = TicketComment.builder()
                .ticket(ticket)
                .user(currentUser)
                .message(messageText)
                .build();

        TicketComment saved = commentRepository.save(comment);
        return mapToDto(saved);
    }

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));
    }

    private void validateUserAccess(Ticket ticket, User currentUser) {
        boolean isCreator = ticket.getCreatedBy() != null && ticket.getCreatedBy().getId().equals(currentUser.getId());
        boolean isAssignedEngineer = ticket.getAssignedTo() != null && ticket.getAssignedTo().getId().equals(currentUser.getId());
        boolean isSupport = currentUser.getRole() == Role.SUPPORT;

        if (!isCreator && !isAssignedEngineer) {
            // Allow support team access if unassigned or assigned to them
            if (!(isSupport && (ticket.getAssignedTo() == null || ticket.getAssignedTo().getId().equals(currentUser.getId())))) {
                throw new AccessDeniedException("You are not authorized to participate in this ticket conversation.");
            }
        }
    }

    private TicketCommentDto mapToDto(TicketComment comment) {
        return TicketCommentDto.builder()
                .id(comment.getId())
                .ticketId(comment.getTicket().getId())
                .userId(comment.getUser().getId())
                .userName(comment.getUser().getName())
                .userRole(comment.getUser().getRole() != null ? comment.getUser().getRole().name() : "EMPLOYEE")
                .message(comment.getMessage())
                .createdAt(comment.getCreatedAt())
                .build();
    }
}
