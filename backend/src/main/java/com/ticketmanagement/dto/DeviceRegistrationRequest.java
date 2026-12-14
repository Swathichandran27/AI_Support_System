package com.ticketmanagement.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DeviceRegistrationRequest {

    @NotBlank(message = "Device name is required")
    @Size(max = 150)
    private String deviceName;

    @NotBlank(message = "Operating system is required")
    @Size(max = 100)
    private String operatingSystem;
}