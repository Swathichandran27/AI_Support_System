package com.ticketmanagement.controller;

import com.ticketmanagement.dto.TicketCreateRequest;
import com.ticketmanagement.dto.TicketDto;
import com.ticketmanagement.entity.Status;
import com.ticketmanagement.service.TicketService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/tickets")
@RequiredArgsConstructor
@Tag(name = "Tickets", description = "Endpoints for ticket management")
public class TicketController {

    private final TicketService ticketService;
    private final com.ticketmanagement.service.KnowledgeAgentService knowledgeAgentService;

    @PostMapping("/check-similar")
    @Operation(summary = "Check for similar issues in the knowledge base before creating a ticket")
    public ResponseEntity<java.util.List<com.ticketmanagement.dto.SimilarIssueResponse>> checkSimilar(
            @Valid @RequestBody com.ticketmanagement.dto.KnowledgeSearchRequest request) {
        String query = request.getTitle() + " " + request.getDescription();
        return ResponseEntity.ok(knowledgeAgentService.findSimilarIssues(query));
    }

    @PostMapping
    @Operation(summary = "Create a new ticket")
    public ResponseEntity<TicketDto> createTicket(@Valid @RequestBody TicketCreateRequest request) {
        return new ResponseEntity<>(ticketService.createTicket(request), HttpStatus.CREATED);
    }

    @GetMapping
    @Operation(summary = "Get all tickets (Support role only)")
    @PreAuthorize("hasRole('SUPPORT')")
    public ResponseEntity<Page<TicketDto>> getAllTickets(Pageable pageable) {
        return ResponseEntity.ok(ticketService.getAllTickets(pageable));
    }

    @GetMapping("/my")
    @Operation(summary = "Get tickets created by the current user")
    public ResponseEntity<Page<TicketDto>> getMyTickets(Pageable pageable) {
        return ResponseEntity.ok(ticketService.getMyTickets(pageable));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get ticket by ID")
    public ResponseEntity<TicketDto> getTicketById(@PathVariable Long id) {
        return ResponseEntity.ok(ticketService.getTicketById(id));
    }

    @PutMapping("/{id}/assign")
    @Operation(summary = "Assign a ticket to a support engineer (Support role only)")
    @PreAuthorize("hasRole('SUPPORT')")
    public ResponseEntity<TicketDto> assignTicket(@PathVariable Long id, @RequestParam Long assignedToId) {
        return ResponseEntity.ok(ticketService.assignTicket(id, assignedToId));
    }

    @PutMapping("/{id}/status")
    @Operation(summary = "Update ticket status")
    public ResponseEntity<TicketDto> updateStatus(@PathVariable Long id, @RequestParam Status status) {
        return ResponseEntity.ok(ticketService.updateTicketStatus(id, status));
    }

    @PutMapping("/{id}/resolution")
    @Operation(summary = "Add resolution notes and mark as resolved (Support role only)")
    @PreAuthorize("hasRole('SUPPORT')")
    public ResponseEntity<TicketDto> addResolutionNotes(@PathVariable Long id, @RequestBody String notes) {
        return ResponseEntity.ok(ticketService.addResolutionNotes(id, notes));
    }

    @PostMapping("/{id}/resolve-duplicate-review")
    @Operation(summary = "Resolve duplicate review (Confirm or reject possible duplicate flag)")
    public ResponseEntity<TicketDto> resolveDuplicateReview(
            @PathVariable Long id,
            @RequestBody com.ticketmanagement.dto.DuplicateReviewRequest request) {
        return ResponseEntity.ok(ticketService.resolveDuplicateReview(id, request.getConfirmed()));
    }

    @PostMapping("/{id}/link-master")
    @Operation(summary = "Link a duplicate ticket to a master ticket")
    public ResponseEntity<TicketDto> linkToMasterTicket(
            @PathVariable Long id,
            @RequestParam Long masterTicketId) {
        return ResponseEntity.ok(ticketService.linkToMasterTicket(id, masterTicketId));
    }

    @PostMapping("/{id}/resolve")
    @Operation(summary = "Get AI Resolution Recommendation for a ticket")
    public ResponseEntity<com.ticketmanagement.dto.ResolutionResultDto> resolveTicket(@PathVariable Long id) {
        return ResponseEntity.ok(ticketService.resolveTicket(id));
    }

    @PostMapping("/{id}/route")
    @Operation(summary = "Run AI Routing Agent for an existing ticket")
    public ResponseEntity<TicketDto> runRouting(@PathVariable Long id) {
        return ResponseEntity.ok(ticketService.runRouting(id));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a ticket")
    public ResponseEntity<Void> deleteTicket(@PathVariable Long id) {
        ticketService.deleteTicket(id);
        return ResponseEntity.noContent().build();
    }
}
