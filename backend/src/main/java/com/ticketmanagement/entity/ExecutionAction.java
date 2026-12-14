package com.ticketmanagement.entity;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum ExecutionAction {

    CHECK_DISK_SPACE(
            "LOW",
            false,
            false,
            false
    ),

    CHECK_NETWORK(
            "LOW",
            false,
            false,
            false
    ),

    CHECK_PRINT_SPOOLER(
            "LOW",
            false,
            false,
            false
    ),

    FLUSH_DNS_CACHE(
            "MEDIUM",
            true,
            true,
            true
    ),

    RESTART_PRINT_SPOOLER(
            "MEDIUM",
            true,
            true,
            true
    );

    private final String riskLevel;

    private final boolean remediation;

    private final boolean requiresApproval;

    private final boolean requiresAdmin;
}