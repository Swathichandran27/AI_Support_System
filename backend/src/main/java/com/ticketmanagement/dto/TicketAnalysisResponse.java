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
    private String category;
    private String subcategory;
    private String priority;
    private String reasoning;
    private Boolean isDuplicate;
    private Long duplicateTicketId;
    private Long possibleDuplicateOfTicketId;
    private String duplicateReasoning;
    private Double classificationConfidence;
    private Boolean needsHumanReview;
    private Double similarityScore;
}
