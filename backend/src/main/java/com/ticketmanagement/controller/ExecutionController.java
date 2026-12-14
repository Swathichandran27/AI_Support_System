package com.ticketmanagement.controller;

import com.ticketmanagement.dto.ActionExecutionRequest;
import com.ticketmanagement.dto.ExecutionResponseDto;
import com.ticketmanagement.service.ExecutionService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/executions")
@RequiredArgsConstructor
@PreAuthorize("hasRole('EMPLOYEE')")
@Tag(
        name = "Execution Requests",
        description = "Authorized endpoint execution request management"
)
public class ExecutionController {

    private final ExecutionService executionService;

    // CREATE EXECUTION REQUEST

    @PostMapping("/request")
    @Operation(summary = "Create an execution request")
    public ResponseEntity<ExecutionResponseDto> createRequest(
            @Valid @RequestBody ActionExecutionRequest request) {

        ExecutionResponseDto response =
                executionService.createExecutionRequest(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .cacheControl(CacheControl.noStore())
                .body(response);
    }

    // GET EXECUTION REQUEST

    @GetMapping("/{requestId}")
    @Operation(summary = "Get execution request details")
    public ResponseEntity<ExecutionResponseDto> getRequest(
            @PathVariable String requestId) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(
                        executionService.getExecutionRequest(
                                requestId
                        )
                );
    }

    // GET TICKET EXECUTION HISTORY

    @GetMapping("/ticket/{ticketId}")
    @Operation(summary = "Get execution history for a ticket")
    public ResponseEntity<List<ExecutionResponseDto>>
    getTicketExecutions(
            @PathVariable Long ticketId) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(
                        executionService.getTicketExecutions(
                                ticketId
                        )
                );
    }

    // CANCEL EXECUTION REQUEST

    @PutMapping("/{requestId}/cancel")
    @Operation(summary = "Cancel a pending execution request")
    public ResponseEntity<ExecutionResponseDto> cancelRequest(
            @PathVariable String requestId) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(
                        executionService.cancelExecutionRequest(
                                requestId
                        )
                );
    }

    // HANDLE EXECUTION WORKFLOW ERRORS

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> handleExecutionError(
            ResponseStatusException exception) {

        String message = exception.getReason() == null
                ? "Execution request could not be processed."
                : exception.getReason();

        return ResponseEntity
                .status(exception.getStatusCode())
                .cacheControl(CacheControl.noStore())
                .body(Map.of(
                        "status",
                        exception.getStatusCode().value(),
                        "message",
                        message
                ));
    }
}