package com.ticketmanagement.service;

import com.ticketmanagement.dto.ActionExecutionRequest;
import com.ticketmanagement.dto.ExecutionResponseDto;

import java.util.List;

public interface ExecutionService {

    ExecutionResponseDto createExecutionRequest(
            ActionExecutionRequest request
    );

    ExecutionResponseDto getExecutionRequest(
            String requestId
    );

    List<ExecutionResponseDto> getTicketExecutions(
            Long ticketId
    );

    ExecutionResponseDto cancelExecutionRequest(
            String requestId
    );
}