package com.ticketmanagement.dto;

import com.ticketmanagement.entity.Role;

import lombok.*;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminUserDto {

    private Long id;

    private String name;

    private String email;

    private Role role;

    private Long departmentId;

    private String departmentName;

    private boolean active;

    private boolean remediationApprovalEnabled;

    private LocalDateTime createdAt;
}