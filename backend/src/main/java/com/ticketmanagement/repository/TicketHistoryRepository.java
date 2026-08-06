package com.ticketmanagement.repository;

import com.ticketmanagement.entity.Ticket;
import com.ticketmanagement.entity.TicketHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TicketHistoryRepository extends JpaRepository<TicketHistory, Long> {
    List<TicketHistory> findByTicketOrderByTimestampDesc(Ticket ticket);
    void deleteByTicket(Ticket ticket);
}
