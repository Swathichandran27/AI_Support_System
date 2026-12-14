package com.ticketmanagement.service.impl;

import com.ticketmanagement.dto.EndpointJobDto;
import com.ticketmanagement.dto.EndpointConsentRequest;
import com.ticketmanagement.dto.EndpointExecutionResultRequest;
import com.ticketmanagement.dto.ExecutionResponseDto;

import com.ticketmanagement.entity.*;
import com.ticketmanagement.repository.ExecutionRequestRepository;
import com.ticketmanagement.repository.TicketRepository;
import com.ticketmanagement.service.EndpointDeviceService;
import com.ticketmanagement.service.EndpointExecutionService;
import com.ticketmanagement.service.RemediationPolicyService;

import com.fasterxml.jackson.databind.JsonNode;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class EndpointExecutionServiceImpl
        implements EndpointExecutionService {

    private final EndpointDeviceService endpointDeviceService;
    private final ExecutionRequestRepository executionRepository;
    private final TicketRepository ticketRepository;
    private final ExecutionServiceImpl executionService;
    private final RemediationPolicyService remediationPolicy;

    private static final Set<ExecutionStatus> BUSY_STATUSES =
            EnumSet.of(
                    ExecutionStatus.AWAITING_CONSENT,
                    ExecutionStatus.EXECUTING
            );

    private static final Set<ExecutionStatus> EXPIRABLE_STATUSES =
            EnumSet.of(
                    ExecutionStatus.QUEUED,
                    ExecutionStatus.PENDING_APPROVAL,
                    ExecutionStatus.AWAITING_CONSENT
            );

    private static final Set<String> FAILURE_STATUSES =
            Set.of(
                    "FAILED",
                    "TIMEOUT",
                    "REJECTED",
                    "CONSENT_DENIED",
                    "APPROVAL_REQUIRED",
                    "ADMIN_REQUIRED",
                    "UNSUPPORTED_OS"
            );

    private static final int MAX_RESULT_BYTES = 16000;

    // -------------------------------------------------
    // POLL FOR AN ELIGIBLE JOB
    // -------------------------------------------------

    @Override
    @Transactional
    public EndpointJobDto poll(
            String deviceId,
            String deviceToken) {

        EndpointDevice device =
                endpointDeviceService.authenticateDevice(
                        deviceId,
                        deviceToken
                );

        LocalDateTime now = LocalDateTime.now();

        expirePendingJobs(device, now);

        boolean deviceBusy =
                executionRepository.existsByDevice_IdAndStatusIn(
                        device.getId(),
                        BUSY_STATUSES
                );

        if (deviceBusy) {

            return noJob(
                    "The device already has an active execution job."
            );
        }

        ExecutionRequest job =
                executionRepository
                        .findFirstByDevice_IdAndStatusAndActionInAndExpiresAtAfterOrderByCreatedAtAsc(
                                device.getId(),
                                ExecutionStatus.QUEUED,
                                remediationPolicy.getEnabledActions(),
                                now
                        )
                        .orElse(null);

        if (job == null) {

            return noJob("No eligible execution job available.");
        }

        Ticket ticket = ticketRepository
                .findById(job.getTicket().getId())
                .orElse(null);

        if (!remediationPolicy.canAuthorize(
                job,
                device,
                ticket
        )) {

            rejectJob(
                    job,
                    "Job failed execution eligibility checks."
            );

            return noJob(
                    "An ineligible execution request was rejected."
            );
        }

        job.setStatus(
                ExecutionStatus.AWAITING_CONSENT
        );

        executionRepository.saveAndFlush(job);

        return toJobDto(
                job,
                true,
                "Execution job available. Employee consent is required."
        );
    }

    // -------------------------------------------------
    // RECORD EMPLOYEE CONSENT
    // -------------------------------------------------

    @Override
    @Transactional
    public EndpointJobDto recordConsent(
            String deviceId,
            String deviceToken,
            EndpointConsentRequest request) {

        EndpointDevice device =
                endpointDeviceService.authenticateDevice(
                        deviceId,
                        deviceToken
                );

        ExecutionRequest job =
                findOwnedJob(
                        request.getRequestId(),
                        device
                );

        if (job.getStatus()
                != ExecutionStatus.AWAITING_CONSENT) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This job is not awaiting consent."
            );
        }

        LocalDateTime now = LocalDateTime.now();

        if (!job.getExpiresAt().isAfter(now)) {

            expireJob(job);

            return toJobDto(
                    job,
                    false,
                    "Execution request expired."
            );
        }

        if (!Boolean.TRUE.equals(request.getConsent())) {

            job.setUserConsent(false);

            rejectJob(
                    job,
                    "The endpoint declined execution consent."
            );

            return toJobDto(
                    job,
                    false,
                    "Consent denied. No action authorized."
            );
        }

        Ticket ticket = ticketRepository
                .findById(job.getTicket().getId())
                .orElse(null);

        if (!remediationPolicy.canAuthorize(
                job,
                device,
                ticket
        )) {

            rejectJob(
                    job,
                    "Job failed final authorization checks."
            );

            return toJobDto(
                    job,
                    false,
                    "Execution authorization rejected."
            );
        }

        if (!job.getExpiresAt().isAfter(LocalDateTime.now())) {

            expireJob(job);

            return toJobDto(
                    job,
                    false,
                    "Execution request expired."
            );
        }

        job.setUserConsent(true);

        job.setConsentAt(LocalDateTime.now());

        job.setStartedAt(LocalDateTime.now());

        job.setStatus(ExecutionStatus.EXECUTING);

        executionRepository.saveAndFlush(job);

        return toJobDto(
                job,
                true,
                "Endpoint execution authorized."
        );
    }

    // -------------------------------------------------
    // RECEIVE EXECUTION RESULT
    // -------------------------------------------------

    @Override
    @Transactional
    public ExecutionResponseDto submitResult(
            String deviceId,
            String deviceToken,
            EndpointExecutionResultRequest request) {

        EndpointDevice device =
                endpointDeviceService.authenticateDevice(
                        deviceId,
                        deviceToken
                );

        ExecutionRequest job =
                findOwnedJob(
                        request.getRequestId(),
                        device
                );

        if (job.getStatus() != ExecutionStatus.EXECUTING) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This job is not in the executing state."
            );
        }

        if (!job.isUserConsent()
                || job.getConsentAt() == null
                || job.getStartedAt() == null) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "The job was not authorized for execution."
            );
        }

        boolean remediation = job.getAction().isRemediation();

        if (remediation) {

            if (!job.isApprovalGranted()
                    || job.getApprovedBy() == null
                    || job.getApprovedAt() == null
                    || !job.isRequiresApproval()
                    || !job.isRequiresAdmin()
                    || job.getApprovedAt().isAfter(
                            job.getStartedAt()
                    )) {

                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Remediation approval evidence is invalid."
                );
            }

        } else if (!remediationPolicy.isDiagnostic(job)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Diagnostic policy validation failed."
            );
        }

        JsonNode result = request.getResult();

        validateResult(job, result);

        boolean success =
                result.path("success").asBoolean();

        job.setExecutionResult(result.toString());

        job.setCompletedAt(LocalDateTime.now());

        // Execution success alone never proves issue recovery.
        job.setIssueResolved(false);

        if (success) {

            if (remediation) {

                job.setStatus(
                        ExecutionStatus.AWAITING_VERIFICATION
                );

            } else {

                job.setStatus(
                        ExecutionStatus.DIAGNOSTIC_COMPLETED
                );
            }

            job.setFailureReason(null);

        } else {

            job.setStatus(ExecutionStatus.FAILED);

            job.setFailureReason(
                    "Endpoint reported "
                            + result.path("executionStatus").asText()
            );
        }

        ExecutionRequest saved =
                executionRepository.saveAndFlush(job);

        return executionService.toDto(saved);
    }

    // -------------------------------------------------
    // VALIDATE EXECUTION EVIDENCE
    // -------------------------------------------------

    private void validateResult(
            ExecutionRequest job,
            JsonNode result) {

        if (result == null || !result.isObject()) {

            throw invalidResult(
                    "Execution result must be a JSON object."
            );
        }

        int resultSize = result.toString()
                .getBytes(StandardCharsets.UTF_8).length;

        if (resultSize > MAX_RESULT_BYTES) {

            throw invalidResult(
                    "Execution result exceeds the permitted size."
            );
        }

        if (!result.path("success").isBoolean()) {

            throw invalidResult(
                    "A boolean success field is required."
            );
        }

        if (!result.path("action").isTextual()
                || !job.getAction().name().equals(
                        result.path("action").asText()
                )) {

            throw invalidResult(
                    "Result action does not match the authorized job."
            );
        }

        String expectedType =
                job.getAction().isRemediation()
                        ? "REMEDIATION"
                        : "DIAGNOSTIC";

        if (!expectedType.equals(
                result.path("actionType").asText()
        )) {

            throw invalidResult(
                    "Result action type is invalid."
            );
        }

        if (!job.getRiskLevel().equals(
                result.path("riskLevel").asText()
        )) {

            throw invalidResult(
                    "Result risk level is invalid."
            );
        }

        if (!result.path("issueResolved").isBoolean()
                || result.path("issueResolved").asBoolean()) {

            throw invalidResult(
                    "Execution results cannot directly resolve tickets."
            );
        }

        if (!result.path("executionStatus").isTextual()) {

            throw invalidResult(
                    "An execution status is required."
            );
        }

        boolean success =
                result.path("success").asBoolean();

        String executionStatus =
                result.path("executionStatus").asText();

        if (success && !"COMPLETED".equals(executionStatus)) {

            throw invalidResult(
                    "Successful results must have COMPLETED status."
            );
        }

        if (!success
                && !FAILURE_STATUSES.contains(executionStatus)) {

            throw invalidResult(
                    "Unrecognized failure status."
            );
        }

        if (success && !result.path("details").isObject()) {

            throw invalidResult(
                    "Successful execution requires structured evidence."
            );
        }

        if (success && job.getAction().isRemediation()) {

            validateRemediationEvidence(
                    job.getAction(),
                    result.path("details")
            );
        }
    }

    // -------------------------------------------------
    // VALIDATE REMEDIATION EVIDENCE
    // -------------------------------------------------

    private void validateRemediationEvidence(
            ExecutionAction action,
            JsonNode details) {

        JsonNode before = details.path("before");
        JsonNode after = details.path("after");

        if (!before.isObject() || !after.isObject()) {

            throw invalidResult(
                    "Before-and-after evidence is required."
            );
        }

        if (!details.path("userConfirmationRequired")
                .isBoolean()
                || !details.path("userConfirmationRequired")
                        .asBoolean()) {

            throw invalidResult(
                    "Employee outcome confirmation is required."
            );
        }

        switch (action) {

            case FLUSH_DNS_CACHE -> {

                if (!details.path("commandSuccessful")
                        .isBoolean()
                        || !details.path("commandSuccessful")
                                .asBoolean()
                        || !details.path("commandReturnCode")
                                .isIntegralNumber()
                        || details.path("commandReturnCode")
                                .asInt() != 0
                        || !before.path("dnsResolutionSuccessful")
                                .isBoolean()
                        || !after.path("dnsResolutionSuccessful")
                                .isBoolean()
                        || !details.path("dnsRecoveryObserved")
                                .isBoolean()) {

                    throw invalidResult(
                            "DNS remediation evidence is incomplete."
                    );
                }

                boolean recoveryObserved =
                        !before.path("dnsResolutionSuccessful")
                                .asBoolean()
                        && after.path("dnsResolutionSuccessful")
                                .asBoolean();

                if (recoveryObserved
                        != details.path("dnsRecoveryObserved")
                                .asBoolean()) {

                    throw invalidResult(
                            "DNS recovery evidence is inconsistent."
                    );
                }

                String expectedVerificationStatus =
                        recoveryObserved
                                ? "RECOVERY_OBSERVED"
                                : "NO_RECOVERY_CONFIRMED";

                if (!expectedVerificationStatus.equals(
                        details.path("verificationStatus").asText()
                )) {

                    throw invalidResult(
                            "DNS verification status is inconsistent."
                    );
                }
            }

            case RESTART_PRINT_SPOOLER -> {

                if (!before.path("querySuccessful").isBoolean()
                        || !before.path("querySuccessful").asBoolean()
                        || !after.path("querySuccessful").isBoolean()
                        || !after.path("querySuccessful").asBoolean()
                        || !"RUNNING".equals(
                                after.path("serviceStatus").asText()
                        )
                        || !details.path("serviceRunningVerified")
                                .isBoolean()
                        || !details.path("serviceRunningVerified")
                                .asBoolean()
                        || !"SERVICE_RUNNING_VERIFIED".equals(
                                details.path("verificationStatus")
                                        .asText()
                        )) {

                    throw invalidResult(
                            "Print Spooler recovery evidence is invalid."
                    );
                }
            }

            default -> throw invalidResult(
                    "Unsupported remediation action."
            );
        }
    }

    // -------------------------------------------------
    // EXPIRE OLD EXECUTION REQUESTS
    // -------------------------------------------------

    private void expirePendingJobs(
            EndpointDevice device,
            LocalDateTime now) {

        List<ExecutionRequest> expiredJobs =
                executionRepository
                        .findByDevice_IdAndStatusInAndExpiresAtLessThanEqual(
                                device.getId(),
                                EXPIRABLE_STATUSES,
                                now
                        );

        for (ExecutionRequest candidate : expiredJobs) {

            ExecutionRequest job =
                    executionRepository
                            .findByRequestIdForUpdate(
                                    candidate.getRequestId()
                            )
                            .orElseThrow();

            if (EXPIRABLE_STATUSES.contains(job.getStatus())
                    && !job.getExpiresAt().isAfter(now)) {

                job.setStatus(ExecutionStatus.EXPIRED);

                job.setCompletedAt(now);

                job.setIssueResolved(false);

                job.setFailureReason(
                        "Execution request expired before execution."
                );

                executionRepository.save(job);
            }
        }

        executionRepository.flush();
    }

    private void expireJob(ExecutionRequest job) {

        job.setStatus(ExecutionStatus.EXPIRED);

        job.setCompletedAt(LocalDateTime.now());

        job.setIssueResolved(false);

        job.setFailureReason(
                "Execution request expired before authorization."
        );

        executionRepository.saveAndFlush(job);
    }

    private void rejectJob(
            ExecutionRequest job,
            String reason) {

        job.setStatus(ExecutionStatus.REJECTED);

        job.setCompletedAt(LocalDateTime.now());

        job.setIssueResolved(false);

        job.setFailureReason(reason);

        executionRepository.saveAndFlush(job);
    }

    // -------------------------------------------------
    // OWNERSHIP VALIDATION
    // -------------------------------------------------

    private ExecutionRequest findOwnedJob(
            String requestId,
            EndpointDevice device) {

        ExecutionRequest job =
                executionRepository
                        .findByRequestIdForUpdate(requestId)
                        .orElseThrow(this::jobNotFound);

        Long ownerId = device.getUser().getId();

        if (!job.getDevice().getId().equals(device.getId())
                || !job.getRequestedBy().getId().equals(ownerId)
                || !job.getTicket().getCreatedBy().getId()
                        .equals(ownerId)) {

            throw jobNotFound();
        }

        return job;
    }

    private ResponseStatusException jobNotFound() {

        return new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Execution job not found."
        );
    }

    private ResponseStatusException invalidResult(
            String message) {

        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                message
        );
    }

    // -------------------------------------------------
    // RESPONSE MAPPING
    // -------------------------------------------------

    private EndpointJobDto noJob(String message) {

        return EndpointJobDto.builder()
                .jobAvailable(false)
                .message(message)
                .build();
    }

    private EndpointJobDto toJobDto(
            ExecutionRequest job,
            boolean available,
            String message) {

        return EndpointJobDto.builder()
                .jobAvailable(available)
                .requestId(job.getRequestId())
                .ticketId(job.getTicket().getId())
                .ticketTitle(job.getTicket().getTitle())
                .deviceId(job.getDevice().getDeviceId())
                .action(job.getAction().name())
                .riskLevel(job.getRiskLevel())
                .status(job.getStatus().name())
                .requiresApproval(job.isRequiresApproval())
                .approvalGranted(job.isApprovalGranted())
                .requiresAdmin(job.isRequiresAdmin())
                .requiresUserConsent(true)
                .expiresAt(job.getExpiresAt())
                .message(message)
                .build();
    }
}