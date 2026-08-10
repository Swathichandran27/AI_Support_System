package com.ticketmanagement.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ResolutionResultDto {
    private Long ticketId;
    private String decision;
    private String riskLevel;
    private SuggestedResolutionDto suggestedResolution;
    private Boolean automationAllowed;
    private String automationAction;
    private Boolean requiresApproval;
    private String status;
    private String reason;
    private String error;
}
