package com.ticketmanagement.dto;

import com.fasterxml.jackson.databind.JsonNode;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EndpointExecutionResultRequest {

    @NotBlank
    @Size(max = 36)
    private String requestId;

    @NotNull
    private JsonNode result;
}