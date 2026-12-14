package com.ticketmanagement.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ExecutionVerificationRequest {

    @NotNull(message = "Issue resolution confirmation is required.")
    private Boolean issueResolved;

    @NotBlank(message = "Verification notes are required.")
    @Size(
            max = 1000,
            message = "Verification notes cannot exceed 1000 characters."
    )
    private String notes;
}