package com.ticketmanagement.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "tickets")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Ticket {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Category category;

    private String subcategory;

    private Boolean isDuplicate;

    private Long duplicateOfTicketId;

    private Long possibleDuplicateOfTicketId;

    @Column(columnDefinition = "TEXT")
    private String duplicateReasoning;

    @Builder.Default
    private Boolean needsHumanReview = false;

    @Builder.Default
    private Boolean isMasterIncident = false;

    @Builder.Default
    private Integer affectedUsersCount = 1;

    private LocalDateTime slaDueAt;

    private Double classificationConfidence;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Priority priority;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by", nullable = false)
    private User createdBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_to")
    private User assignedTo;

    @Column(columnDefinition = "TEXT")
    private String resolutionNotes;

    private String attachmentUrl;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    // ── Transient fields: in-memory only, NOT persisted to DB ─────────────────
    // These carry the Knowledge Agent result from AnalysisAgentServiceImpl
    // to TicketServiceImpl within the same createTicket() call.

    /** Resolution text from the knowledge base when a match (≥ 0.80) is found. */
    @Transient
    private String knowledgeSolution;

    /** Cosine similarity score of the matched knowledge document. */
    @Transient
    private Double knowledgeSimilarity;

    /** Primary key of the matched knowledge base document. */
    @Transient
    private Long knowledgeDocId;

    /**
     * Set by AnalysisAgentServiceImpl after the AI service responds.
     * FALSE  → Knowledge match found: DO NOT save this ticket.
     * TRUE   → No knowledge match: proceed with normal ticket creation.
     * NULL   → AI service unavailable: apply fail-safe (save ticket).
     */
    @Transient
    @Builder.Default
    private Boolean createTicketNeeded = null;

    /** When true, overrides knowledge match short-circuit and forces ticket creation. */
    @Transient
    private Boolean forceCreate;

    /** Prepared resolution context input for downstream Resolution Agent. */
    @Transient
    private com.ticketmanagement.dto.ResolutionContext resolutionContext;

    /** Processed Resolution Agent result recommendation. */
    @Transient
    private com.ticketmanagement.dto.ResolutionResultDto resolutionResult;

    /** Processed Routing Agent result recommendation. */
    @Transient
    private com.ticketmanagement.dto.RoutingResultDto routingResult;

    /** Processed Routing Agent notification payload. */
    @Transient
    private com.ticketmanagement.dto.RoutingConfirmationDto routingNotification;
}
