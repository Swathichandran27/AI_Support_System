package com.ticketmanagement.dto;

import jakarta.validation.constraints.*;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AdminEngineerUpdateRequest {

    @NotBlank
    @Size(max = 100)
    private String name;

    @NotNull
    @Positive
    private Long departmentId;
}