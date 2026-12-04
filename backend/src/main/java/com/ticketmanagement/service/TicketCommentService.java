package com.ticketmanagement.service;

import com.ticketmanagement.dto.TicketCommentDto;
import com.ticketmanagement.dto.TicketCommentRequest;

import java.util.List;

public interface TicketCommentService {

    List<TicketCommentDto> getCommentsForTicket(Long ticketId);

    TicketCommentDto addComment(Long ticketId, TicketCommentRequest request);
}
