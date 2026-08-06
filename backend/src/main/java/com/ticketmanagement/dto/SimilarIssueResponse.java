package com.ticketmanagement.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SimilarIssueResponse {
    private Long id;
    private String issue;
    private String description;
    private String resolution;
    private Double similarityScore;
}
