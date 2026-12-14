package com.ticketmanagement.service;

import com.ticketmanagement.dto.EndpointJobDto;
import com.ticketmanagement.dto.EndpointConsentRequest;
import com.ticketmanagement.dto.EndpointExecutionResultRequest;
import com.ticketmanagement.dto.ExecutionResponseDto;

public interface EndpointExecutionService {

    EndpointJobDto poll(
            String deviceId,
            String deviceToken
    );

    EndpointJobDto recordConsent(
            String deviceId,
            String deviceToken,
            EndpointConsentRequest request
    );

    ExecutionResponseDto submitResult(
            String deviceId,
            String deviceToken,
            EndpointExecutionResultRequest request
    );
}