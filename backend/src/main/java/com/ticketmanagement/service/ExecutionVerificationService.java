package com.ticketmanagement.service;

import com.ticketmanagement.dto.ExecutionResponseDto;
import com.ticketmanagement.dto.ExecutionVerificationRequest;

import com.ticketmanagement.entity.*;

import com.ticketmanagement.repository.ExecutionRequestRepository;
import com.ticketmanagement.repository.TicketRepository;
import com.ticketmanagement.repository.UserRepository;

import com.ticketmanagement.security.CustomUserDetails;
import com.ticketmanagement.service.impl.ExecutionServiceImpl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class ExecutionVerificationService {

    private final ExecutionRequestRepository executionRepository;

    private final TicketRepository ticketRepository;

    private final UserRepository userRepository;

    private final ExecutionServiceImpl executionService;

    private final ObjectMapper objectMapper;

    // -------------------------------------------------
    // VERIFY REMEDIATION OUTCOME
    // -------------------------------------------------

    @Transactional
    public ExecutionResponseDto verifyExecution(
            String requestId,
            ExecutionVerificationRequest request) {

        User employee = getCurrentEmployee();

        if (request == null
                || request.getIssueResolved() == null
                || request.getNotes() == null
                || request.getNotes().isBlank()
                || request.getNotes().length() > 1000) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Valid verification confirmation and notes are required."
            );
        }

        ExecutionRequest candidate =
                executionRepository.findByRequestId(requestId)
                        .orElseThrow(this::notFound);

        if (!candidate.getRequestedBy().getId()
                .equals(employee.getId())) {

            throw notFound();
        }

        // Lock ticket before locking execution request.

        Ticket ticket = ticketRepository
                .findByIdForUpdate(candidate.getTicket().getId())
                .orElseThrow(this::notFound);

        ExecutionRequest job =
                executionRepository
                        .findByRequestIdForUpdate(requestId)
                        .orElseThrow(this::notFound);

        if (!job.getRequestedBy().getId()
                .equals(employee.getId())
                || !ticket.getCreatedBy().getId()
                        .equals(employee.getId())
                || !job.getDevice().getUser().getId()
                        .equals(employee.getId())) {

            throw notFound();
        }

        if (job.getStatus()
                != ExecutionStatus.AWAITING_VERIFICATION) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This execution is not awaiting verification."
            );
        }

        if (ticket.getStatus() == Status.RESOLVED
                || ticket.getStatus() == Status.CLOSED) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "The ticket is already resolved or closed."
            );
        }

        validateExecutionHistory(job);

        JsonNode evidence = readExecutionEvidence(job);

        boolean employeeConfirmed =
                Boolean.TRUE.equals(request.getIssueResolved());

        LocalDateTime now = LocalDateTime.now();

        ObjectNode verification =
                objectMapper.createObjectNode();

        verification.put(
                "verificationSource",
                "EMPLOYEE_CONFIRMATION"
        );

        verification.put(
                "verifiedBy",
                employee.getId()
        );

        verification.put(
                "verifiedAt",
                now.toString()
        );

        verification.put(
                "action",
                job.getAction().name()
        );

        verification.put(
                "employeeConfirmedResolved",
                employeeConfirmed
        );

        verification.put(
                "employeeNotes",
                request.getNotes().trim()
        );

        verification.put(
                "technicalExecutionSuccessful",
                evidence.path("success").asBoolean()
        );

        verification.put(
                "technicalVerificationStatus",
                evidence.path("details")
                        .path("verificationStatus")
                        .asText("UNKNOWN")
        );

        verification.put(
                "independentTechnicalProof",
                false
        );

        job.setVerifiedAt(now);

        job.setIssueResolved(employeeConfirmed);

        if (employeeConfirmed) {

            job.setStatus(ExecutionStatus.VERIFIED);

            job.setFailureReason(null);

            verification.put(
                    "outcome",
                    "EMPLOYEE_CONFIRMED_RECOVERY"
            );

            ticket.setStatus(Status.RESOLVED);

            String resolutionNotes =
                    "Employee-confirmed remediation: "
                            + job.getAction().name()
                            + "\nExecution request: "
                            + job.getRequestId()
                            + "\nEmployee verification: "
                            + request.getNotes().trim();

            String existingNotes =
                    ticket.getResolutionNotes();

            if (existingNotes != null
                    && !existingNotes.isBlank()) {

                resolutionNotes =
                        existingNotes
                                + "\n\n"
                                + resolutionNotes;
            }

            ticket.setResolutionNotes(resolutionNotes);

            ticketRepository.save(ticket);

        } else {

            job.setStatus(ExecutionStatus.FAILED);

            job.setFailureReason(
                    "Employee confirmed that the original issue persists."
            );

            verification.put(
                    "outcome",
                    "ISSUE_PERSISTS"
            );

            // Keep the original ticket active for IT support.
        }

        verification.put(
                "issueResolved",
                employeeConfirmed
        );

        verification.put(
                "ticketStatus",
                ticket.getStatus().name()
        );

        job.setVerificationResult(
                verification.toString()
        );

        ExecutionRequest saved =
                executionRepository.saveAndFlush(job);

        return executionService.toDto(saved);
    }

    // -------------------------------------------------
    // VALIDATE EXECUTION HISTORY
    // -------------------------------------------------

    private void validateExecutionHistory(
            ExecutionRequest job) {

        if (job.getAction() == null
                || !job.getAction().isRemediation()
                || !job.isRequiresApproval()
                || !job.isRequiresAdmin()
                || !job.isApprovalGranted()
                || !job.isUserConsent()
                || job.getApprovedBy() == null
                || job.getApprovedAt() == null
                || job.getConsentAt() == null
                || job.getStartedAt() == null
                || job.getCompletedAt() == null
                || job.getVerifiedAt() != null
                || job.getApprovedAt().isAfter(
                        job.getStartedAt()
                )
                || job.getConsentAt().isAfter(
                        job.getStartedAt()
                )
                || job.getStartedAt().isAfter(
                        job.getCompletedAt()
                )) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Execution authorization history is incomplete."
            );
        }

        if (job.getAction() != ExecutionAction.FLUSH_DNS_CACHE
                && job.getAction()
                != ExecutionAction.RESTART_PRINT_SPOOLER) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Unsupported remediation action."
            );
        }
    }

    // -------------------------------------------------
    // VALIDATE STORED EXECUTION EVIDENCE
    // -------------------------------------------------

    private JsonNode readExecutionEvidence(
            ExecutionRequest job) {

        if (job.getExecutionResult() == null
                || job.getExecutionResult().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Execution evidence is unavailable."
            );
        }

        JsonNode evidence;

        try {

            evidence = objectMapper.readTree(
                    job.getExecutionResult()
            );

        } catch (Exception exception) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Stored execution evidence is invalid."
            );
        }

        if (evidence == null
                || !evidence.isObject()
                || !evidence.path("success").isBoolean()
                || !evidence.path("success").asBoolean()
                || !job.getAction().name().equals(
                        evidence.path("action").asText()
                )
                || !"REMEDIATION".equals(
                        evidence.path("actionType").asText()
                )
                || !"MEDIUM".equals(
                        evidence.path("riskLevel").asText()
                )
                || !"COMPLETED".equals(
                        evidence.path("executionStatus").asText()
                )
                || !evidence.path("issueResolved").isBoolean()
                || evidence.path("issueResolved").asBoolean()
                || !evidence.path("details").isObject()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Successful remediation evidence is required."
            );
        }

        JsonNode details = evidence.path("details");

        if (!details.path("userConfirmationRequired")
                .isBoolean()
                || !details.path("userConfirmationRequired")
                        .asBoolean()
                || !details.path("before").isObject()
                || !details.path("after").isObject()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Remediation verification evidence is incomplete."
            );
        }

        switch (job.getAction()) {

            case FLUSH_DNS_CACHE -> {

                if (!details.path("commandSuccessful")
                        .isBoolean()
                        || !details.path("commandSuccessful")
                                .asBoolean()
                        || !details.path("commandReturnCode")
                                .isIntegralNumber()
                        || details.path("commandReturnCode")
                                .asInt() != 0) {

                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "DNS cache flush was not successful."
                    );
                }
            }

            case RESTART_PRINT_SPOOLER -> {

                if (!details.path("serviceRunningVerified")
                        .isBoolean()
                        || !details.path("serviceRunningVerified")
                                .asBoolean()
                        || !"RUNNING".equals(
                                details.path("after")
                                        .path("serviceStatus")
                                        .asText()
                        )) {

                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Print Spooler recovery was not confirmed."
                    );
                }
            }

            default -> throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Unsupported verification action."
            );
        }

        return evidence;
    }

    // -------------------------------------------------
    // AUTHENTICATED EMPLOYEE
    // -------------------------------------------------

    private User getCurrentEmployee() {

        Authentication authentication =
                SecurityContextHolder.getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || !(authentication.getPrincipal()
                        instanceof CustomUserDetails principal)) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication is required."
            );
        }

        User employee = userRepository
                .findById(principal.getUser().getId())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.UNAUTHORIZED,
                                "Authenticated user not found."
                        )
                );

        if (employee.getRole() != Role.EMPLOYEE) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only employees can verify their remediation outcomes."
            );
        }

        return employee;
    }

    private ResponseStatusException notFound() {

        return new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Execution request not found."
        );
    }
}