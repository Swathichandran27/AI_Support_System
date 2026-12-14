package com.ticketmanagement.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ExecutionApprovalRequest {

    @NotNull(message = "Approval decision is required.")
    private Boolean approved;

    @NotBlank(message = "Approval or rejection notes are required.")
    @Size(max = 1000, message = "Notes cannot exceed 1000 characters.")
    private String notes;
}