package com.ticketmanagement.entity;

import jakarta.persistence.*;
import lombok.*;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "execution_requests",
        indexes = {
                @Index(
                        name = "idx_execution_device_status",
                        columnList = "device_id, status"
                ),
                @Index(
                        name = "idx_execution_ticket",
                        columnList = "ticket_id"
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ExecutionRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(
            nullable = false,
            unique = true,
            updatable = false,
            length = 36
    )
    private String requestId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "ticket_id",
            nullable = false,
            updatable = false
    )
    private Ticket ticket;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "device_id",
            nullable = false,
            updatable = false
    )
    private EndpointDevice device;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "requested_by",
            nullable = false,
            updatable = false
    )
    private User requestedBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "approved_by")
    private User approvedBy;

    @Enumerated(EnumType.STRING)
    @Column(
            nullable = false,
            updatable = false,
            length = 50
    )
    private ExecutionAction action;

    @Column(
            nullable = false,
            updatable = false,
            length = 20
    )
    private String riskLevel;

    @Column(nullable = false, updatable = false)
    private boolean requiresApproval;

    @Column(nullable = false, updatable = false)
    private boolean requiresAdmin;

    @Builder.Default
    @Column(nullable = false)
    private boolean userConsent = false;

    @Builder.Default
    @Column(nullable = false)
    private boolean approvalGranted = false;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private ExecutionStatus status;

    @Column(columnDefinition = "TEXT")
    private String executionResult;

    @Column(columnDefinition = "TEXT")
    private String verificationResult;

    @Column(columnDefinition = "TEXT")
    private String failureReason;

    @Column(columnDefinition = "TEXT")
    private String approvalNotes;

    @Builder.Default
    @Column(nullable = false)
    private boolean issueResolved = false;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    private LocalDateTime approvedAt;

    private LocalDateTime consentAt;

    private LocalDateTime startedAt;

    private LocalDateTime completedAt;

    private LocalDateTime verifiedAt;

    @Column(nullable = false)
    private LocalDateTime expiresAt;

    @Version
    private Long version;
}