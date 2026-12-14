package com.ticketmanagement.controller;

import com.ticketmanagement.dto.*;
import com.ticketmanagement.entity.AdminAuditLog;
import com.ticketmanagement.entity.Department;
import com.ticketmanagement.service.AdminService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;

    @GetMapping("/dashboard")
    public Map<String, Object> getDashboard() {

        return adminService.getDashboard();
    }

    @GetMapping("/users")
    public List<AdminUserDto> getUsers() {

        return adminService.getUsers();
    }

    @GetMapping("/engineers")
    public List<AdminUserDto> getEngineers() {

        return adminService.getEngineers();
    }

    @PostMapping("/engineers")
    public ResponseEntity<AdminUserDto> createEngineer(
            @Valid @RequestBody
            AdminCreateEngineerRequest request) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .cacheControl(CacheControl.noStore())
                .body(adminService.createEngineer(request));
    }

    @PutMapping("/engineers/{engineerId}")
    public AdminUserDto updateEngineer(
            @PathVariable Long engineerId,
            @Valid @RequestBody
            AdminEngineerUpdateRequest request) {

        return adminService.updateEngineer(
                engineerId,
                request
        );
    }

    @PutMapping("/engineers/{engineerId}/active")
    public AdminUserDto setEngineerActive(
            @PathVariable Long engineerId,
            @Valid @RequestBody AdminBooleanRequest request) {

        return adminService.setEngineerActive(
                engineerId,
                request.getEnabled()
        );
    }

    @PutMapping("/engineers/{engineerId}/remediation-permission")
    public AdminUserDto setEngineerPermission(
            @PathVariable Long engineerId,
            @Valid @RequestBody AdminBooleanRequest request) {

        return adminService.setEngineerPermission(
                engineerId,
                request.getEnabled()
        );
    }

    @GetMapping("/departments")
    public List<Department> getDepartments() {

        return adminService.getDepartments();
    }

    @PostMapping("/departments")
    public ResponseEntity<Department> createDepartment(
            @Valid @RequestBody
            AdminDepartmentRequest request) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(adminService.createDepartment(request));
    }

    @GetMapping("/remediation-policy")
    public Map<String, Object> getPolicy() {

        return adminService.getPolicy();
    }

    @PutMapping("/remediation-policy")
    public Map<String, Object> setPolicy(
            @Valid @RequestBody AdminBooleanRequest request) {

        return adminService.setPolicy(
                request.getEnabled()
        );
    }

    @GetMapping("/audit-logs")
    public List<AdminAuditLog> getAuditLogs() {

        return adminService.getAuditLogs();
    }
}