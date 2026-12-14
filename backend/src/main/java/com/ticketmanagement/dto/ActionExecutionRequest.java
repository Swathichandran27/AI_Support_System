package com.ticketmanagement.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ActionExecutionRequest {

    @NotNull
    @Positive
    private Long ticketId;

    @NotBlank
    @Size(max = 36)
    private String deviceId;

    @NotBlank
    @Size(max = 50)
    private String action;
}