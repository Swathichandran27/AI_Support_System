package com.ticketmanagement.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RoutingResultDto {
    private Long ticketId;
    private String category;
    private String priority;
    private String assignedTeam;
    private String teamDecision;
    private List<Map<String, Object>> eligibleEngineers;
    private Map<String, Object> selectedEngineer;
    private Map<String, Object> assignedEngineer;
    private String routingDecision;
    private String assignmentStatus;
    private Boolean requiresEscalation;
    private String reason;
}
