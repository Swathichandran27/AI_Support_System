package com.ticketmanagement.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RoutingConfirmationDto {
    private Long ticketId;
    private Map<String, Object> routingConfirmation;
    private Map<String, Object> notification;
}
