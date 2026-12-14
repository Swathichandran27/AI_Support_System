package com.ticketmanagement.dto;

import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Builder
public class EndpointJobDto {

    private boolean jobAvailable;

    private String requestId;

    private Long ticketId;

    private String ticketTitle;

    private String deviceId;

    private String action;

    private String riskLevel;

    private String status;

    private boolean requiresApproval;

    private boolean approvalGranted;

    private boolean requiresAdmin;

    private boolean requiresUserConsent;

    private LocalDateTime expiresAt;

    private String message;
}