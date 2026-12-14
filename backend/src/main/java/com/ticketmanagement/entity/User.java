package com.ticketmanagement.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "department_id")
    private Department department;

    @Builder.Default
    @Column(
            name = "active",
            nullable = false,
            columnDefinition = "boolean default true"
    )
    private boolean active = true;

    @Builder.Default
    @Column(
            name = "remediation_approval_enabled",
            nullable = false,
            columnDefinition = "boolean default false"
    )
    private boolean remediationApprovalEnabled = false;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;
}