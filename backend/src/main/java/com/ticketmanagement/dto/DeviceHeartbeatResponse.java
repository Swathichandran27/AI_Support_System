package com.ticketmanagement.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class DeviceHeartbeatResponse {

    private final String deviceId;

    private final String deviceName;

    private final boolean authenticated;

    private final LocalDateTime lastSeenAt;

    private final String message;
}