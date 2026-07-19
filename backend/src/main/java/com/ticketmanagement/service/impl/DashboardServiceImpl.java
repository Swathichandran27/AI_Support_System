package com.ticketmanagement.service.impl;

import com.ticketmanagement.entity.Category;
import com.ticketmanagement.entity.Priority;
import com.ticketmanagement.entity.Status;
import com.ticketmanagement.repository.TicketRepository;
import com.ticketmanagement.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class DashboardServiceImpl implements DashboardService {

    private final TicketRepository ticketRepository;

    @Override
    public Map<String, Object> getSummary() {
        Map<String, Object> summary = new HashMap<>();

        summary.put("totalTickets", ticketRepository.count());
        summary.put("openTickets", ticketRepository.countByStatus(Status.OPEN));
        summary.put("inProgressTickets", ticketRepository.countByStatus(Status.IN_PROGRESS));
        summary.put("resolvedTickets", ticketRepository.countByStatus(Status.RESOLVED));
        summary.put("closedTickets", ticketRepository.countByStatus(Status.CLOSED));
        
        summary.put("highPriority", ticketRepository.countByPriority(Priority.HIGH));
        summary.put("criticalPriority", ticketRepository.countByPriority(Priority.CRITICAL));
        
        return summary;
    }
}
