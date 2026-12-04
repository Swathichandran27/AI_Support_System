package com.ticketmanagement.dto;

import com.ticketmanagement.entity.Category;
import com.ticketmanagement.entity.Priority;
import com.ticketmanagement.entity.Status;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class TicketDto {
    private Long id;
    private String title;
    private String description;
    private Category category;
    private String subcategory;
    private Priority priority;
    private Status status;
    private Boolean isDuplicate;
    private Long duplicateOfTicketId;
    private Long possibleDuplicateOfTicketId;
    private String duplicateReasoning;
    private Boolean needsHumanReview;
    private Boolean isMasterIncident;
    private Integer affectedUsersCount;
    private LocalDateTime slaDueAt;
    private Double classificationConfidence;
    private UserDto createdBy;
    private UserDto assignedTo;
    private String resolutionNotes;
    private String attachmentUrl;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    // ── Master Ticket / Linked Duplicate details ──
    private java.util.List<TicketDto> linkedTickets;
    private String masterTicketTitle;

    // ── Knowledge Agent response fields (only set when ticket creation is suppressed) ──
    /** true when the AI found a known solution and ticket was NOT created. */
    private Boolean knowledgeMatchFound;
    /** The full resolution text from the knowledge base. */
    private String knowledgeSolution;
    /** Cosine similarity score of the matched knowledge document. */
    private Double knowledgeSimilarity;
    /** ID of the matched knowledge base document. */
    private Long knowledgeDocId;

    /** Prepared resolution context input for downstream Resolution Agent. */
    private ResolutionContext resolutionContext;

    /** Processed Resolution Agent recommendation result. */
    private ResolutionResultDto resolutionResult;

    /** Processed Routing Agent decision result. */
    private RoutingResultDto routingResult;

    /** Processed Routing Agent notification payload. */
    private RoutingConfirmationDto routingNotification;
}
