package com.ticketmanagement.entity;

public enum ExecutionStatus {

    PENDING_APPROVAL,

    QUEUED,

    AWAITING_CONSENT,

    EXECUTING,

    DIAGNOSTIC_COMPLETED,

    AWAITING_VERIFICATION,

    VERIFIED,

    REJECTED,

    FAILED,

    CANCELLED,

    EXPIRED
}