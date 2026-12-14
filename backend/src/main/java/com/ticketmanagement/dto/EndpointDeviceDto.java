package com.ticketmanagement.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class EndpointDeviceDto {

    private final String deviceId;

    private final String deviceName;

    private final String operatingSystem;

    private final boolean active;

    private final LocalDateTime registeredAt;

    private final LocalDateTime lastSeenAt;
}