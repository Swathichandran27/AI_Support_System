package com.ticketmanagement.controller;

import com.ticketmanagement.dto.DeviceRegistrationRequest;
import com.ticketmanagement.dto.DeviceRegistrationResponse;
import com.ticketmanagement.dto.EndpointDeviceDto;
import com.ticketmanagement.service.EndpointDeviceService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/devices")
@RequiredArgsConstructor
@PreAuthorize("hasRole('EMPLOYEE')")
@Tag(
        name = "Endpoint Devices",
        description = "Employee endpoint device management"
)
public class EndpointDeviceController {

    private final EndpointDeviceService endpointDeviceService;

    @PostMapping("/register")
    @Operation(summary = "Register a new endpoint device")
    public ResponseEntity<DeviceRegistrationResponse> registerDevice(
            @Valid @RequestBody DeviceRegistrationRequest request) {

        DeviceRegistrationResponse response =
                endpointDeviceService.registerDevice(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .cacheControl(CacheControl.noStore())
                .body(response);
    }

    @GetMapping("/my")
    @Operation(summary = "Get devices owned by the current employee")
    public ResponseEntity<List<EndpointDeviceDto>> getMyDevices() {

        return ResponseEntity.ok(
                endpointDeviceService.getMyDevices()
        );
    }

    @PutMapping("/{deviceId}/deactivate")
    @Operation(summary = "Deactivate an owned endpoint device")
    public ResponseEntity<EndpointDeviceDto> deactivateDevice(
            @PathVariable String deviceId) {

        return ResponseEntity.ok(
                endpointDeviceService.deactivateDevice(deviceId)
        );
    }
}