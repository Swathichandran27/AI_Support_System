package com.ticketmanagement.dto;

import com.ticketmanagement.entity.ExecutionStatus;

import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Builder
public class ExecutionResponseDto {

    private String requestId;

    private Long ticketId;

    private String deviceId;

    private String deviceName;

    private String action;

    private String riskLevel;

    private ExecutionStatus status;

    private boolean requiresApproval;

    private boolean requiresAdmin;

    private boolean approvalGranted;

    private boolean userConsent;

    private boolean issueResolved;

    private Long requestedBy;

    private Long approvedBy;

    private String executionResult;

    private String verificationResult;

    private String failureReason;

    private String approvalNotes;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    private LocalDateTime approvedAt;

    private LocalDateTime consentAt;

    private LocalDateTime startedAt;

    private LocalDateTime completedAt;

    private LocalDateTime verifiedAt;

    private LocalDateTime expiresAt;
}