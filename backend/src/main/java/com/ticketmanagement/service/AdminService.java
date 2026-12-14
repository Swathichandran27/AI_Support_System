package com.ticketmanagement.service;

import com.ticketmanagement.dto.*;
import com.ticketmanagement.entity.*;
import com.ticketmanagement.repository.*;
import com.ticketmanagement.security.CustomUserDetails;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
public class AdminService {

    public static final String REMEDIATION_POLICY_KEY =
            "ENDPOINT_REMEDIATION";

    private final UserRepository userRepository;

    private final DepartmentRepository departmentRepository;

    private final TicketRepository ticketRepository;

    private final SystemPolicyRepository policyRepository;

    private final AdminAuditLogRepository auditRepository;

    private final PasswordEncoder passwordEncoder;

    // -----------------------------------------------
    // ADMIN AUTHENTICATION
    // -----------------------------------------------

    private User requireAdmin() {

        Authentication authentication =
                SecurityContextHolder.getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || !(authentication.getPrincipal()
                        instanceof CustomUserDetails principal)) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required."
            );
        }

        User admin = userRepository
                .findById(principal.getUser().getId())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.UNAUTHORIZED,
                                "Administrator not found."
                        ));

        if (admin.getRole() != Role.ADMIN
                || !admin.isActive()) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Administrator access required."
            );
        }

        return admin;
    }

    // -----------------------------------------------
    // DASHBOARD
    // -----------------------------------------------

    @Transactional(readOnly = true)
    public Map<String, Object> getDashboard() {

        requireAdmin();

        List<User> users = userRepository.findAll();

        Map<String, Object> dashboard =
                new LinkedHashMap<>();

        dashboard.put(
                "totalEmployees",
                users.stream()
                        .filter(u -> u.getRole() == Role.EMPLOYEE)
                        .count()
        );

        dashboard.put(
                "totalEngineers",
                users.stream()
                        .filter(u -> u.getRole() == Role.SUPPORT)
                        .count()
        );

        dashboard.put(
                "activeEngineers",
                users.stream()
                        .filter(u -> u.getRole() == Role.SUPPORT)
                        .filter(User::isActive)
                        .count()
        );

        dashboard.put(
                "inactiveEngineers",
                users.stream()
                        .filter(u -> u.getRole() == Role.SUPPORT)
                        .filter(u -> !u.isActive())
                        .count()
        );

        dashboard.put(
                "trustedEngineers",
                users.stream()
                        .filter(u -> u.getRole() == Role.SUPPORT)
                        .filter(User::isActive)
                        .filter(User::isRemediationApprovalEnabled)
                        .count()
        );

        dashboard.put(
                "totalDepartments",
                departmentRepository.count()
        );

        dashboard.put(
                "totalTickets",
                ticketRepository.count()
        );

        dashboard.put(
                "openTickets",
                ticketRepository.countByStatus(Status.OPEN)
        );

        dashboard.put(
                "assignedTickets",
                ticketRepository.countByStatus(Status.ASSIGNED)
        );

        dashboard.put(
                "inProgressTickets",
                ticketRepository.countByStatus(Status.IN_PROGRESS)
        );

        dashboard.put(
                "resolvedTickets",
                ticketRepository.countByStatus(Status.RESOLVED)
        );

        dashboard.put(
                "closedTickets",
                ticketRepository.countByStatus(Status.CLOSED)
        );

        dashboard.put(
                "remediationEnabled",
                isRemediationEnabled()
        );

        return dashboard;
    }

    // -----------------------------------------------
    // USERS
    // -----------------------------------------------

    @Transactional(readOnly = true)
    public List<AdminUserDto> getUsers() {

        requireAdmin();

        return userRepository.findAllByOrderByNameAsc()
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AdminUserDto> getEngineers() {

        requireAdmin();

        return userRepository
                .findByRoleOrderByNameAsc(Role.SUPPORT)
                .stream()
                .map(this::toDto)
                .toList();
    }

    // -----------------------------------------------
    // CREATE ENGINEER
    // -----------------------------------------------

    @Transactional
    public AdminUserDto createEngineer(
            AdminCreateEngineerRequest request) {

        User admin = requireAdmin();

        String name = request.getName().trim();

        String email = request.getEmail()
                .trim()
                .toLowerCase(Locale.ROOT);

        String password = request.getPassword();

        if (name.isBlank() || name.length() > 100) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid engineer name."
            );
        }

        if (password.length() < 12
                || password.getBytes(
                        StandardCharsets.UTF_8
                ).length > 72) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password must contain at least 12 characters "
                            + "and at most 72 UTF-8 bytes."
            );
        }

        if (userRepository.existsByEmail(email)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An account with this email already exists."
            );
        }

        Department department =
                requireDepartment(request.getDepartmentId());

        User engineer = User.builder()
                .name(name)
                .email(email)
                .password(passwordEncoder.encode(password))
                .role(Role.SUPPORT)
                .department(department)
                .active(true)
                .remediationApprovalEnabled(false)
                .build();

        engineer = userRepository.saveAndFlush(engineer);

        audit(
                admin,
                "ENGINEER_CREATED",
                engineer.getId(),
                "Support engineer account created."
        );

        return toDto(engineer);
    }

    // -----------------------------------------------
    // UPDATE ENGINEER
    // -----------------------------------------------

    @Transactional
    public AdminUserDto updateEngineer(
            Long engineerId,
            AdminEngineerUpdateRequest request) {

        User admin = requireAdmin();

        User engineer = requireEngineer(engineerId);

        String name = request.getName().trim();

        if (name.isBlank() || name.length() > 100) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid engineer name."
            );
        }

        Department department =
                requireDepartment(request.getDepartmentId());

        engineer.setName(name);

        engineer.setDepartment(department);

        engineer = userRepository.saveAndFlush(engineer);

        audit(
                admin,
                "ENGINEER_UPDATED",
                engineerId,
                "Engineer name or department updated."
        );

        return toDto(engineer);
    }

    // -----------------------------------------------
    // ACTIVATE / DEACTIVATE ENGINEER
    // -----------------------------------------------

    @Transactional
    public AdminUserDto setEngineerActive(
            Long engineerId,
            boolean enabled) {

        User admin = requireAdmin();

        User engineer = requireEngineer(engineerId);

        if (!enabled) {

            boolean hasUnfinishedTickets =
                    ticketRepository
                            .findAllByAssignedTo(engineer)
                            .stream()
                            .anyMatch(ticket ->
                                    ticket.getStatus() != Status.RESOLVED
                                    && ticket.getStatus() != Status.CLOSED
                            );

            if (hasUnfinishedTickets) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Reassign or complete this engineer's "
                                + "active tickets before deactivation."
                );
            }

            // Reactivation must not restore old permissions.

            engineer.setRemediationApprovalEnabled(false);
        }

        engineer.setActive(enabled);

        engineer = userRepository.saveAndFlush(engineer);

        audit(
                admin,
                enabled
                        ? "ENGINEER_ACTIVATED"
                        : "ENGINEER_DEACTIVATED",
                engineerId,
                "Engineer active status changed to " + enabled
        );

        return toDto(engineer);
    }

    // -----------------------------------------------
    // REMEDIATION APPROVAL PERMISSION
    // -----------------------------------------------

    @Transactional
    public AdminUserDto setEngineerPermission(
            Long engineerId,
            boolean enabled) {

        User admin = requireAdmin();

        User engineer = requireEngineer(engineerId);

        if (enabled && !engineer.isActive()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot grant permission to an inactive engineer."
            );
        }

        engineer.setRemediationApprovalEnabled(enabled);

        engineer = userRepository.saveAndFlush(engineer);

        audit(
                admin,
                enabled
                        ? "REMEDIATION_PERMISSION_GRANTED"
                        : "REMEDIATION_PERMISSION_REVOKED",
                engineerId,
                "Remediation approval permission changed to "
                        + enabled
        );

        return toDto(engineer);
    }

    // -----------------------------------------------
    // DEPARTMENTS
    // -----------------------------------------------

    @Transactional(readOnly = true)
    public List<Department> getDepartments() {

        requireAdmin();

        return departmentRepository.findAll()
                .stream()
                .sorted(Comparator.comparing(
                        Department::getDepartmentName,
                        String.CASE_INSENSITIVE_ORDER
                ))
                .toList();
    }

    @Transactional
    public Department createDepartment(
            AdminDepartmentRequest request) {

        User admin = requireAdmin();

        String name = request.getDepartmentName().trim();

        if (name.isBlank() || name.length() > 100) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid department name."
            );
        }

        boolean exists = departmentRepository.findAll()
                .stream()
                .anyMatch(department ->
                        department.getDepartmentName()
                                .equalsIgnoreCase(name)
                );

        if (exists) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Department already exists."
            );
        }

        Department department = Department.builder()
                .departmentName(name)
                .build();

        department = departmentRepository.saveAndFlush(
                department
        );

        audit(
                admin,
                "DEPARTMENT_CREATED",
                null,
                "Department created: " + name
        );

        return department;
    }

    // -----------------------------------------------
    // GLOBAL REMEDIATION POLICY
    // -----------------------------------------------

    @Transactional(readOnly = true)
    public Map<String, Object> getPolicy() {

        requireAdmin();

        Map<String, Object> response =
                new LinkedHashMap<>();

        SystemPolicy policy = policyRepository
                .findById(REMEDIATION_POLICY_KEY)
                .orElse(null);

        response.put(
                "enabled",
                policy != null && policy.isEnabled()
        );

        response.put(
                "updatedAt",
                policy != null ? policy.getUpdatedAt() : null
        );

        response.put(
                "updatedBy",
                policy != null ? policy.getUpdatedBy() : null
        );

        return response;
    }

    @Transactional
    public Map<String, Object> setPolicy(boolean enabled) {

        User admin = requireAdmin();

        SystemPolicy policy = policyRepository
                .findById(REMEDIATION_POLICY_KEY)
                .orElseGet(() -> SystemPolicy.builder()
                        .policyKey(REMEDIATION_POLICY_KEY)
                        .build());

        policy.setEnabled(enabled);

        policy.setUpdatedAt(LocalDateTime.now());

        policy.setUpdatedBy(admin.getId());

        policyRepository.saveAndFlush(policy);

        audit(
                admin,
                enabled
                        ? "GLOBAL_REMEDIATION_ENABLED"
                        : "GLOBAL_REMEDIATION_DISABLED",
                null,
                "Global remediation policy changed to " + enabled
        );

        return getPolicy();
    }

    private boolean isRemediationEnabled() {

        return policyRepository
                .findById(REMEDIATION_POLICY_KEY)
                .map(SystemPolicy::isEnabled)
                .orElse(false);
    }

    // -----------------------------------------------
    // AUDIT HISTORY
    // -----------------------------------------------

    @Transactional(readOnly = true)
    public List<AdminAuditLog> getAuditLogs() {

        requireAdmin();

        return auditRepository.findTop100ByOrderByIdDesc();
    }

    private void audit(
            User admin,
            String action,
            Long targetUserId,
            String details) {

        AdminAuditLog log = AdminAuditLog.builder()
                .adminId(admin.getId())
                .action(action)
                .targetUserId(targetUserId)
                .details(details)
                .build();

        auditRepository.save(log);
    }

    // -----------------------------------------------
    // HELPERS
    // -----------------------------------------------

    private User requireEngineer(Long engineerId) {

        User user = userRepository.findById(engineerId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Engineer not found."
                        ));

        if (user.getRole() != Role.SUPPORT) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This operation applies only to support engineers."
            );
        }

        return user;
    }

    private Department requireDepartment(Long departmentId) {

        if (departmentId == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Department is required."
            );
        }

        return departmentRepository.findById(departmentId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Department not found."
                        ));
    }

    private AdminUserDto toDto(User user) {

        Department department = user.getDepartment();

        return AdminUserDto.builder()
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .role(user.getRole())
                .departmentId(
                        department != null
                                ? department.getId()
                                : null
                )
                .departmentName(
                        department != null
                                ? department.getDepartmentName()
                                : null
                )
                .active(user.isActive())
                .remediationApprovalEnabled(
                        user.isRemediationApprovalEnabled()
                )
                .createdAt(user.getCreatedAt())
                .build();
    }
}