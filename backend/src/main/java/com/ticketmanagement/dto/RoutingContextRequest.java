package com.ticketmanagement.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RoutingContextRequest {
    private Long ticketId;
    private String title;
    private String description;
    private String category;
    private String subcategory;
    private String priority;
    private Boolean executeAssignment;
}
