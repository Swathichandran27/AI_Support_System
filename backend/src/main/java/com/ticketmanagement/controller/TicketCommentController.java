package com.ticketmanagement.controller;

import com.ticketmanagement.dto.TicketCommentDto;
import com.ticketmanagement.dto.TicketCommentRequest;
import com.ticketmanagement.service.TicketCommentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tickets/{ticketId}/comments")
@RequiredArgsConstructor
@Tag(name = "Ticket Comments", description = "Endpoints for support conversation and ticket comments")
public class TicketCommentController {

    private final TicketCommentService commentService;

    @GetMapping
    @Operation(summary = "Get comments for a ticket")
    public ResponseEntity<List<TicketCommentDto>> getComments(@PathVariable Long ticketId) {
        return ResponseEntity.ok(commentService.getCommentsForTicket(ticketId));
    }

    @PostMapping
    @Operation(summary = "Add a comment to a ticket")
    public ResponseEntity<TicketCommentDto> addComment(
            @PathVariable Long ticketId,
            @Valid @RequestBody TicketCommentRequest request) {
        return new ResponseEntity<>(commentService.addComment(ticketId, request), HttpStatus.CREATED);
    }
}
