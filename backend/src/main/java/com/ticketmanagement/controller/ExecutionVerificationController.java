package com.ticketmanagement.controller;

import com.ticketmanagement.dto.ExecutionResponseDto;
import com.ticketmanagement.dto.ExecutionVerificationRequest;

import com.ticketmanagement.service.ExecutionVerificationService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/execution-verifications")
@RequiredArgsConstructor
@PreAuthorize("hasRole('EMPLOYEE')")
public class ExecutionVerificationController {

    private final ExecutionVerificationService verificationService;

    @PutMapping("/{requestId}")
    public ResponseEntity<ExecutionResponseDto> verifyExecution(
            @PathVariable String requestId,
            @Valid @RequestBody
            ExecutionVerificationRequest request) {

        ExecutionResponseDto response =
                verificationService.verifyExecution(
                        requestId,
                        request
                );

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(response);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> handleStatusException(
            ResponseStatusException exception) {

        return ResponseEntity
                .status(exception.getStatusCode())
                .cacheControl(CacheControl.noStore())
                .body(
                        Map.of(
                                "status",
                                exception.getStatusCode().value(),

                                "message",
                                exception.getReason() == null
                                        ? "Request failed."
                                        : exception.getReason()
                        )
                );
    }
}