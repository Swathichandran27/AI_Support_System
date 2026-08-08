package com.ticketmanagement.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TicketAnalysisResponse {
    // ── Classification fields ──────────────────────────────────────────────────
    private String category;
    private String subcategory;
    private String priority;
    private String reasoning;
    private Double classificationConfidence;
    private Boolean needsHumanReview;

    // ── Knowledge Agent fields (populated when knowledge match ≥ 0.80) ─────────
    private Boolean knowledgeMatch;       // true = known solution found, stop here
    private Long knowledgeDocId;          // ID of the matching knowledge base document
    private String knowledgeText;         // Full text of the knowledge base resolution
    private Double knowledgeSimilarity;   // Cosine similarity score of the match
    private Boolean createTicketNeeded;   // false when knowledge match found

    // ── Duplicate detection fields (only populated when no knowledge match) ────
    private Boolean isDuplicate;
    private Long duplicateTicketId;
    private Long possibleDuplicateOfTicketId;
    private String duplicateReasoning;
    private Double similarityScore;
}
