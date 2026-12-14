package com.ticketmanagement.controller;

import com.ticketmanagement.dto.ExecutionApprovalRequest;
import com.ticketmanagement.dto.ExecutionResponseDto;

import com.ticketmanagement.service.ExecutionApprovalService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/execution-approvals")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPPORT')")
@Tag(
        name = "Execution Approvals",
        description = "Support engineer remediation review"
)
public class ExecutionApprovalController {

    private final ExecutionApprovalService approvalService;

    // -------------------------------------------------
    // GET PENDING APPROVAL REQUESTS
    // -------------------------------------------------

    @GetMapping("/pending")
    @Operation(
            summary = "Get pending approvals for assigned tickets"
    )
    public ResponseEntity<List<ExecutionResponseDto>>
    getPendingApprovals() {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(
                        approvalService.getPendingApprovals()
                );
    }

    // -------------------------------------------------
    // GET TICKET EXECUTION HISTORY
    // -------------------------------------------------

    @GetMapping("/ticket/{ticketId}")
    @Operation(
            summary = "Get execution history for an assigned ticket"
    )
    public ResponseEntity<List<ExecutionResponseDto>>
    getTicketExecutions(
            @PathVariable Long ticketId) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(
                        approvalService.getTicketExecutions(ticketId)
                );
    }

    // -------------------------------------------------
    // APPROVE OR REJECT REQUEST
    // -------------------------------------------------

    @PutMapping("/{requestId}/decision")
    @Operation(
            summary = "Approve or reject a remediation request"
    )
    public ResponseEntity<ExecutionResponseDto> reviewRequest(
            @PathVariable String requestId,
            @Valid @RequestBody ExecutionApprovalRequest decision) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(
                        approvalService.reviewRequest(
                                requestId,
                                decision
                        )
                );
    }

    // -------------------------------------------------
    // HANDLE APPROVAL ERRORS
    // -------------------------------------------------

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> handleApprovalError(
            ResponseStatusException exception) {

        String message =
                exception.getReason() == null
                        ? "Approval request could not be processed."
                        : exception.getReason();

        return ResponseEntity
                .status(exception.getStatusCode())
                .cacheControl(CacheControl.noStore())
                .body(
                        Map.of(
                                "status",
                                exception.getStatusCode().value(),
                                "message",
                                message
                        )
                );
    }
}