package com.ticketmanagement.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class DeviceRegistrationResponse {

    private final String deviceId;

    private final String deviceName;

    private final String operatingSystem;

    private final String deviceToken;

    private final boolean active;

    private final String message;
}