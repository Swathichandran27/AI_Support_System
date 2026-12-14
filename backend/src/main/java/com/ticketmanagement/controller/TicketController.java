package com.ticketmanagement.controller;

import com.ticketmanagement.dto.*;
import com.ticketmanagement.entity.Status;
import com.ticketmanagement.service.KnowledgeAgentService;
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

import java.util.List;

@RestController
@RequestMapping("/api/tickets")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('EMPLOYEE', 'SUPPORT')")
@Tag(name = "Tickets", description = "Endpoints for ticket management")
public class TicketController {

    private final TicketService ticketService;
    private final KnowledgeAgentService knowledgeAgentService;

    @PostMapping("/check-similar")
    @Operation(summary = "Check for similar knowledge base issues")
    public ResponseEntity<List<SimilarIssueResponse>> checkSimilar(
            @Valid @RequestBody KnowledgeSearchRequest request) {

        String query =
                request.getTitle() + " " + request.getDescription();

        return ResponseEntity.ok(
                knowledgeAgentService.findSimilarIssues(query)
        );
    }

    @PostMapping
    @Operation(summary = "Create a new ticket")
    public ResponseEntity<TicketDto> createTicket(
            @Valid @RequestBody TicketCreateRequest request) {

        return new ResponseEntity<>(
                ticketService.createTicket(request),
                HttpStatus.CREATED
        );
    }

    @GetMapping
    @PreAuthorize("hasRole('SUPPORT')")
    @Operation(summary = "Get all tickets")
    public ResponseEntity<Page<TicketDto>> getAllTickets(
            Pageable pageable) {

        return ResponseEntity.ok(
                ticketService.getAllTickets(pageable)
        );
    }

    @GetMapping("/my")
    @Operation(summary = "Get current user's tickets")
    public ResponseEntity<Page<TicketDto>> getMyTickets(
            Pageable pageable) {

        return ResponseEntity.ok(
                ticketService.getMyTickets(pageable)
        );
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get authorized ticket details")
    public ResponseEntity<TicketDto> getTicketById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                ticketService.getTicketById(id)
        );
    }

    @PutMapping("/{id}/assign")
    @PreAuthorize("hasRole('SUPPORT')")
    @Operation(summary = "Assign ticket to support engineer")
    public ResponseEntity<TicketDto> assignTicket(
            @PathVariable Long id,
            @RequestParam Long assignedToId) {

        return ResponseEntity.ok(
                ticketService.assignTicket(id, assignedToId)
        );
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('SUPPORT')")
    @Operation(summary = "Update authorized ticket status")
    public ResponseEntity<TicketDto> updateStatus(
            @PathVariable Long id,
            @RequestParam Status status) {

        return ResponseEntity.ok(
                ticketService.updateTicketStatus(id, status)
        );
    }

    @PutMapping("/{id}/resolution")
    @PreAuthorize("hasRole('SUPPORT')")
    @Operation(summary = "Manually resolve ticket with resolution notes")
    public ResponseEntity<TicketDto> addResolutionNotes(
            @PathVariable Long id,
            @RequestBody String notes) {

        return ResponseEntity.ok(
                ticketService.addResolutionNotes(id, notes)
        );
    }

    @PostMapping("/{id}/resolve-duplicate-review")
    @PreAuthorize("hasRole('SUPPORT')")
    @Operation(summary = "Confirm or reject duplicate review")
    public ResponseEntity<TicketDto> resolveDuplicateReview(
            @PathVariable Long id,
            @RequestBody DuplicateReviewRequest request) {

        return ResponseEntity.ok(
                ticketService.resolveDuplicateReview(
                        id,
                        request.getConfirmed()
                )
        );
    }

    @PostMapping("/{id}/link-master")
    @PreAuthorize("hasRole('SUPPORT')")
    @Operation(summary = "Link duplicate to master ticket")
    public ResponseEntity<TicketDto> linkToMasterTicket(
            @PathVariable Long id,
            @RequestParam Long masterTicketId) {

        return ResponseEntity.ok(
                ticketService.linkToMasterTicket(
                        id,
                        masterTicketId
                )
        );
    }

    @PostMapping("/{id}/resolve")
    @Operation(summary = "Get AI resolution recommendation")
    public ResponseEntity<ResolutionResultDto> resolveTicket(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                ticketService.resolveTicket(id)
        );
    }

    @PostMapping("/{id}/route")
    @Operation(summary = "Run AI routing for an authorized ticket")
    public ResponseEntity<TicketDto> runRouting(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                ticketService.runRouting(id)
        );
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete ticket without execution audit records")
    public ResponseEntity<Void> deleteTicket(
            @PathVariable Long id) {

        ticketService.deleteTicket(id);

        return ResponseEntity.noContent().build();
    }
}