package com.ticketmanagement.service;

import com.ticketmanagement.entity.*;

import com.ticketmanagement.repository.UserRepository;
import com.ticketmanagement.repository.SystemPolicyRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class RemediationPolicyService {

    private final UserRepository userRepository;

    private final SystemPolicyRepository policyRepository;

    private static final Set<ExecutionAction> DIAGNOSTICS =
            EnumSet.of(
                    ExecutionAction.CHECK_DISK_SPACE,
                    ExecutionAction.CHECK_NETWORK,
                    ExecutionAction.CHECK_PRINT_SPOOLER
            );

    private static final Set<ExecutionAction> REMEDIATIONS =
            EnumSet.of(
                    ExecutionAction.FLUSH_DNS_CACHE,
                    ExecutionAction.RESTART_PRINT_SPOOLER
            );

    // -----------------------------------------------
    // GLOBAL POLICY
    // -----------------------------------------------

    public boolean isRemediationEnabled() {

        return policyRepository
                .findById(
                        AdminService.REMEDIATION_POLICY_KEY
                )
                .map(SystemPolicy::isEnabled)
                .orElse(false);
    }

    // -----------------------------------------------
    // ENGINEER PERMISSION
    // -----------------------------------------------

    public boolean isTrustedEngineer(User engineer) {

        if (engineer == null
                || engineer.getId() == null) {

            return false;
        }

        User currentEngineer = userRepository
                .findById(engineer.getId())
                .orElse(null);

        return currentEngineer != null
                && currentEngineer.getRole() == Role.SUPPORT
                && currentEngineer.isActive()
                && currentEngineer
                        .isRemediationApprovalEnabled();
    }

    // -----------------------------------------------
    // ENABLED ACTIONS
    // -----------------------------------------------

    public Set<ExecutionAction> getEnabledActions() {

        Set<ExecutionAction> actions =
                EnumSet.copyOf(DIAGNOSTICS);

        if (isRemediationEnabled()) {

            actions.addAll(REMEDIATIONS);
        }

        return actions;
    }

    // -----------------------------------------------
    // DIAGNOSTIC VALIDATION
    // -----------------------------------------------

    public boolean isDiagnostic(ExecutionRequest job) {

        return job != null
                && job.getAction() != null
                && DIAGNOSTICS.contains(job.getAction())
                && !job.getAction().isRemediation()
                && !job.getAction().isRequiresApproval()
                && !job.getAction().isRequiresAdmin()
                && !job.isRequiresApproval()
                && !job.isRequiresAdmin()
                && "LOW".equals(job.getRiskLevel());
    }

    // -----------------------------------------------
    // REMEDIATION VALIDATION
    // -----------------------------------------------

    public boolean isApprovedRemediation(
            ExecutionRequest job,
            Ticket ticket) {

        if (job == null
                || !isRemediationEnabled()
                || job.getAction() == null
                || !REMEDIATIONS.contains(job.getAction())
                || !job.getAction().isRemediation()
                || !job.getAction().isRequiresApproval()
                || !job.getAction().isRequiresAdmin()
                || !job.isRequiresApproval()
                || !job.isRequiresAdmin()
                || !"MEDIUM".equals(job.getRiskLevel())
                || !job.isApprovalGranted()
                || job.getApprovedBy() == null
                || job.getApprovedAt() == null
                || job.getApprovalNotes() == null
                || job.getApprovalNotes().isBlank()) {

            return false;
        }

        if (ticket == null
                || ticket.getAssignedTo() == null
                || ticket.getStatus() == null
                || ticket.getStatus() == Status.RESOLVED
                || ticket.getStatus() == Status.CLOSED) {

            return false;
        }

        Long engineerId =
                job.getApprovedBy().getId();

        if (!ticket.getAssignedTo().getId().equals(engineerId)
                || job.getRequestedBy().getId()
                        .equals(engineerId)) {

            return false;
        }

        return isTrustedEngineer(job.getApprovedBy());
    }

    // -----------------------------------------------
    // FINAL EXECUTION AUTHORIZATION
    // -----------------------------------------------

    public boolean canAuthorize(
            ExecutionRequest job,
            EndpointDevice device,
            Ticket ticket) {

        if (job == null
                || device == null
                || ticket == null
                || !device.isActive()
                || device.getUser() == null
                || device.getUser().getRole() != Role.EMPLOYEE
                || !device.getUser().isActive()
                || job.getExpiresAt() == null
                || !job.getExpiresAt()
                        .isAfter(LocalDateTime.now())
                || ticket.getStatus() == null
                || ticket.getStatus() == Status.RESOLVED
                || ticket.getStatus() == Status.CLOSED) {

            return false;
        }

        Long ownerId = device.getUser().getId();

        if (!job.getDevice().getId().equals(device.getId())
                || !job.getTicket().getId().equals(ticket.getId())
                || !job.getRequestedBy().getId().equals(ownerId)
                || !ticket.getCreatedBy().getId().equals(ownerId)) {

            return false;
        }

        return isDiagnostic(job)
                || isApprovedRemediation(job, ticket);
    }
}