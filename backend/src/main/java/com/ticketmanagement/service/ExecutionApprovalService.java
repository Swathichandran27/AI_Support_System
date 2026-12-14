package com.ticketmanagement.service;

import com.ticketmanagement.dto.ExecutionApprovalRequest;
import com.ticketmanagement.dto.ExecutionResponseDto;

import com.ticketmanagement.entity.*;

import com.ticketmanagement.repository.ExecutionRequestRepository;
import com.ticketmanagement.repository.UserRepository;

import com.ticketmanagement.security.CustomUserDetails;
import com.ticketmanagement.service.impl.ExecutionServiceImpl;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.EnumSet;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class ExecutionApprovalService {

    private final ExecutionRequestRepository executionRepository;

    private final UserRepository userRepository;

    private final ExecutionServiceImpl executionService;

    private final RemediationPolicyService remediationPolicy;

    private static final Set<ExecutionAction> APPROVABLE_ACTIONS =
            EnumSet.of(
                    ExecutionAction.FLUSH_DNS_CACHE,
                    ExecutionAction.RESTART_PRINT_SPOOLER
            );

    // -------------------------------------------------
    // GET PENDING APPROVALS
    // -------------------------------------------------

    @Transactional(readOnly = true)
    public List<ExecutionResponseDto> getPendingApprovals() {

        User engineer = getCurrentSupportEngineer();

        if (!remediationPolicy.isRemediationEnabled()
                || !remediationPolicy.isTrustedEngineer(engineer)) {
            return List.of();
        }

        LocalDateTime now = LocalDateTime.now();

        return executionRepository
                .findByStatusOrderByCreatedAtAsc(
                        ExecutionStatus.PENDING_APPROVAL
                )
                .stream()
                .filter(request ->
                        isAssignedEngineer(
                                request.getTicket(),
                                engineer
                        ))
                .filter(request ->
                        request.getExpiresAt() != null
                                && request.getExpiresAt()
                                        .isAfter(now))
                .filter(request ->
                        isTicketActive(request.getTicket()))
                .filter(this::isApprovableRemediation)
                .map(executionService::toDto)
                .toList();
    }

    // -------------------------------------------------
    // GET EXECUTION HISTORY
    // -------------------------------------------------

    @Transactional(readOnly = true)
    public List<ExecutionResponseDto> getTicketExecutions(
            Long ticketId) {

        User engineer = getCurrentSupportEngineer();

        return executionRepository
                .findByTicket_IdOrderByCreatedAtDesc(ticketId)
                .stream()
                .filter(request ->
                        isAssignedEngineer(
                                request.getTicket(),
                                engineer
                        ))
                .map(executionService::toDto)
                .toList();
    }

    // -------------------------------------------------
    // APPROVE OR REJECT REMEDIATION
    // -------------------------------------------------

    @Transactional
    public ExecutionResponseDto reviewRequest(
            String requestId,
            ExecutionApprovalRequest decision) {

        User engineer = getCurrentSupportEngineer();

        if (!remediationPolicy.isRemediationEnabled()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Endpoint remediation is disabled by the administrator."
            );
        }

        if (!remediationPolicy.isTrustedEngineer(engineer)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Remediation approval permission is required."
            );
        }

        if (decision == null
                || decision.getApproved() == null
                || decision.getNotes() == null
                || decision.getNotes().isBlank()
                || decision.getNotes().length() > 1000) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A valid decision and review notes are required."
            );
        }

        ExecutionRequest request =
                executionRepository
                        .findByRequestIdForUpdate(requestId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Execution request not found."
                                ));

        Ticket ticket = request.getTicket();

        if (!isAssignedEngineer(ticket, engineer)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only the assigned support engineer "
                            + "can review this request."
            );
        }

        if (request.getRequestedBy().getId()
                .equals(engineer.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Self-approval is not permitted."
            );
        }

        if (request.getStatus()
                != ExecutionStatus.PENDING_APPROVAL) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This request is not awaiting engineer approval."
            );
        }

        LocalDateTime now = LocalDateTime.now();

        if (request.getExpiresAt() == null
                || !request.getExpiresAt().isAfter(now)) {

            request.setStatus(ExecutionStatus.EXPIRED);

            request.setFailureReason(
                    "Request expired before engineer review."
            );

            request.setCompletedAt(now);

            request.setIssueResolved(false);

            return executionService.toDto(
                    executionRepository.saveAndFlush(request)
            );
        }

        if (!isTicketActive(ticket)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Resolved or closed tickets cannot "
                            + "authorize remediation."
            );
        }

        if (!isApprovableRemediation(request)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This remediation action is not "
                            + "eligible for approval."
            );
        }

        EndpointDevice device = request.getDevice();

        if (!device.isActive()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "The registered endpoint is inactive."
            );
        }

        if (!device.getUser().getId()
                .equals(request.getRequestedBy().getId())
                || !ticket.getCreatedBy().getId()
                        .equals(request.getRequestedBy().getId())
                || device.getUser().getRole() != Role.EMPLOYEE
                || !device.getUser().isActive()) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Execution ownership validation failed."
            );
        }

        if (request.isApprovalGranted()
                || request.isUserConsent()
                || request.getStartedAt() != null
                || request.getApprovedBy() != null
                || request.getApprovedAt() != null) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Execution request contains an invalid review state."
            );
        }

        request.setApprovalNotes(
                decision.getNotes().trim()
        );

        request.setIssueResolved(false);

        if (Boolean.TRUE.equals(decision.getApproved())) {

            request.setApprovedBy(engineer);

            request.setApprovedAt(now);

            request.setApprovalGranted(true);

            request.setStatus(ExecutionStatus.QUEUED);

            request.setFailureReason(null);

        } else {

            request.setApprovalGranted(false);

            request.setStatus(ExecutionStatus.REJECTED);

            request.setFailureReason(
                    "Rejected by assigned trusted support engineer ID "
                            + engineer.getId()
            );

            request.setCompletedAt(now);
        }

        return executionService.toDto(
                executionRepository.saveAndFlush(request)
        );
    }

    // -------------------------------------------------
    // ACTION POLICY VALIDATION
    // -------------------------------------------------

    private boolean isApprovableRemediation(
            ExecutionRequest request) {

        ExecutionAction action = request.getAction();

        return action != null
                && APPROVABLE_ACTIONS.contains(action)
                && action.isRemediation()
                && action.isRequiresApproval()
                && action.isRequiresAdmin()
                && request.isRequiresApproval()
                && request.isRequiresAdmin()
                && "MEDIUM".equals(action.getRiskLevel())
                && "MEDIUM".equals(request.getRiskLevel());
    }

    // -------------------------------------------------
    // TICKET VALIDATION
    // -------------------------------------------------

    private boolean isTicketActive(Ticket ticket) {

        return ticket != null
                && ticket.getStatus() != null
                && ticket.getStatus() != Status.RESOLVED
                && ticket.getStatus() != Status.CLOSED;
    }

    private boolean isAssignedEngineer(
            Ticket ticket,
            User engineer) {

        return ticket != null
                && ticket.getAssignedTo() != null
                && ticket.getAssignedTo().getId()
                        .equals(engineer.getId());
    }

    // -------------------------------------------------
    // TRUSTED SUPPORT ENGINEER AUTHENTICATION
    // -------------------------------------------------

    private User getCurrentSupportEngineer() {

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

        User user = userRepository
                .findById(principal.getUser().getId())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.UNAUTHORIZED,
                                "Authenticated user not found."
                        ));

        if (user.getRole() != Role.SUPPORT || !user.isActive()) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only support engineers can review "
                            + "remediation requests."
            );
        }

        // A SUPPORT role alone is insufficient.

        

        return user;
    }
}