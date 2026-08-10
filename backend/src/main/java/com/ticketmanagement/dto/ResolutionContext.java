package com.ticketmanagement.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ResolutionContext {
    private Long ticketId;
    private String issue;
    private String category;
    private String priority;

    private boolean knowledgeSolutionFound;
    private boolean knowledgeSolutionRelevant;
    private Double similarityScore;

    private String previousResolution;
    private boolean previousResolutionFailed;
}
