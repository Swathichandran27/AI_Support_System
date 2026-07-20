package com.ticketmanagement.service.impl;

import com.ticketmanagement.entity.Category;
import com.ticketmanagement.entity.Priority;
import com.ticketmanagement.entity.Status;
import com.ticketmanagement.entity.Ticket;
import com.ticketmanagement.entity.User;
import com.ticketmanagement.mapper.DtoMapper;
import com.ticketmanagement.repository.TicketRepository;
import com.ticketmanagement.service.DashboardService;
import com.ticketmanagement.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DashboardServiceImpl implements DashboardService {

    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;
    private final DtoMapper dtoMapper;

    @Override
    public Map<String, Object> getSummary() {
        User currentUser = getAuthenticatedUser();
        Map<String, Object> summary = new HashMap<>();

        Map<String, Long> counts = new HashMap<>();
        List<Ticket> recentTickets;

        if (currentUser.getRole().name().equals("EMPLOYEE")) {
            recentTickets = ticketRepository.findAllByCreatedBy(currentUser);
            counts.put("open", recentTickets.stream().filter(t -> t.getStatus() == Status.OPEN).count());
            counts.put("assigned", recentTickets.stream().filter(t -> t.getStatus() == Status.ASSIGNED).count());
            counts.put("inProgress", recentTickets.stream().filter(t -> t.getStatus() == Status.IN_PROGRESS).count());
            counts.put("resolved", recentTickets.stream().filter(t -> t.getStatus() == Status.RESOLVED).count());
            counts.put("closed", recentTickets.stream().filter(t -> t.getStatus() == Status.CLOSED).count());
        } else {
            recentTickets = ticketRepository.findAllByAssignedTo(currentUser);
            counts.put("open", ticketRepository.countByStatus(Status.OPEN));
            counts.put("assigned", ticketRepository.countByStatus(Status.ASSIGNED));
            counts.put("inProgress", ticketRepository.countByStatus(Status.IN_PROGRESS));
            counts.put("resolved", ticketRepository.countByStatus(Status.RESOLVED));
            counts.put("closed", ticketRepository.countByStatus(Status.CLOSED));
        }

        summary.put("counts", counts);
        summary.put(
                "recentTickets",
                recentTickets.stream().map(dtoMapper::toTicketDto).collect(Collectors.toList()));

        return summary;
    }

    private User getAuthenticatedUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String email = auth.getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalStateException("Authenticated user not found"));
    }
}
