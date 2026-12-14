package com.ticketmanagement.dto;

import jakarta.validation.constraints.*;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AdminDepartmentRequest {

    @NotBlank
    @Size(max = 100)
    private String departmentName;
}