package com.ticketmanagement.dto;

import jakarta.validation.constraints.NotNull;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AdminBooleanRequest {

    @NotNull
    private Boolean enabled;
}