// package com.ticketmanagement.service.impl;

// import com.ticketmanagement.dto.ActionExecutionRequest;
// import com.ticketmanagement.dto.ExecutionResponseDto;

// import com.ticketmanagement.entity.EndpointDevice;
// import com.ticketmanagement.entity.ExecutionAction;
// import com.ticketmanagement.entity.ExecutionRequest;
// import com.ticketmanagement.entity.ExecutionStatus;
// import com.ticketmanagement.entity.Role;
// import com.ticketmanagement.entity.Status;
// import com.ticketmanagement.entity.Ticket;
// import com.ticketmanagement.entity.User;

// import com.ticketmanagement.repository.EndpointDeviceRepository;
// import com.ticketmanagement.repository.ExecutionRequestRepository;
// import com.ticketmanagement.repository.TicketRepository;
// import com.ticketmanagement.repository.UserRepository;

// import com.ticketmanagement.security.CustomUserDetails;
// import com.ticketmanagement.service.ExecutionService;

// import lombok.RequiredArgsConstructor;

// import org.springframework.http.HttpStatus;
// import org.springframework.security.core.Authentication;
// import org.springframework.security.core.context.SecurityContextHolder;
// import org.springframework.stereotype.Service;
// import org.springframework.transaction.annotation.Transactional;
// import org.springframework.web.server.ResponseStatusException;

// import java.time.LocalDateTime;
// import java.util.EnumSet;
// import java.util.List;
// import java.util.Locale;
// import java.util.Set;
// import java.util.UUID;

// @Service
// @RequiredArgsConstructor
// public class ExecutionServiceImpl implements ExecutionService {

//     private final ExecutionRequestRepository executionRepository;
//     private final EndpointDeviceRepository deviceRepository;
//     private final TicketRepository ticketRepository;
//     private final UserRepository userRepository;

//     private static final long REQUEST_EXPIRY_MINUTES = 30;

//     private static final Set<ExecutionStatus> ACTIVE_STATUSES =
//         EnumSet.of(
//                 ExecutionStatus.PENDING_APPROVAL,
//                 ExecutionStatus.QUEUED,
//                 ExecutionStatus.AWAITING_CONSENT,
//                 ExecutionStatus.EXECUTING,
//                 ExecutionStatus.AWAITING_VERIFICATION
//         );

//     // -------------------------------------------------
//     // CREATE EXECUTION REQUEST
//     // -------------------------------------------------

//     @Override
//     @Transactional
//     public ExecutionResponseDto createExecutionRequest(
//             ActionExecutionRequest request) {

//         User employee = getCurrentUser();

//         requireEmployee(employee);

//         Ticket ticket = ticketRepository
//                 .findByIdForUpdate(request.getTicketId())
//                 .orElseThrow(() -> new ResponseStatusException(
//                         HttpStatus.NOT_FOUND,
//                         "Ticket not found."
//                 ));

//         validateTicketOwnership(ticket, employee);

//         validateTicketStatus(ticket);

//         EndpointDevice device = deviceRepository
//                 .findByDeviceIdAndUser_Id(
//                         request.getDeviceId().trim(),
//                         employee.getId()
//                 )
//                 .orElseThrow(() -> new ResponseStatusException(
//                         HttpStatus.NOT_FOUND,
//                         "Registered device not found."
//                 ));

//         if (!device.isActive()) {
//             throw new ResponseStatusException(
//                     HttpStatus.CONFLICT,
//                     "The selected endpoint device is inactive."
//             );
//         }

//         ExecutionAction action = parseAction(
//                 request.getAction()
//         );

//         LocalDateTime now = LocalDateTime.now();

//         expirePendingRequests(ticket.getId(), now);

//         boolean existingRequest =
//                 executionRepository.existsByTicket_IdAndStatusIn(
//                         ticket.getId(),
//                         ACTIVE_STATUSES
//                 );

//         if (existingRequest) {
//             throw new ResponseStatusException(
//                     HttpStatus.CONFLICT,
//                     "An active execution request already exists for this ticket."
//             );
//         }

//         ExecutionStatus initialStatus =
//                 action.isRequiresApproval()
//                         ? ExecutionStatus.PENDING_APPROVAL
//                         : ExecutionStatus.QUEUED;

//         ExecutionRequest executionRequest =
//                 ExecutionRequest.builder()
//                         .requestId(UUID.randomUUID().toString())
//                         .ticket(ticket)
//                         .device(device)
//                         .requestedBy(employee)
//                         .action(action)
//                         .riskLevel(action.getRiskLevel())
//                         .requiresApproval(
//                                 action.isRequiresApproval()
//                         )
//                         .requiresAdmin(
//                                 action.isRequiresAdmin()
//                         )
//                         .approvalGranted(false)
//                         .userConsent(false)
//                         .issueResolved(false)
//                         .status(initialStatus)
//                         .expiresAt(
//                                 now.plusMinutes(
//                                         REQUEST_EXPIRY_MINUTES
//                                 )
//                         )
//                         .build();

//         ExecutionRequest savedRequest =
//                 executionRepository.saveAndFlush(
//                         executionRequest
//                 );

//         return toDto(savedRequest);
//     }

//     // -------------------------------------------------
//     // GET SINGLE EXECUTION REQUEST
//     // -------------------------------------------------

//     @Override
//     @Transactional(readOnly = true)
//     public ExecutionResponseDto getExecutionRequest(
//             String requestId) {

//         User currentUser = getCurrentUser();

//         ExecutionRequest executionRequest =
//                 executionRepository.findByRequestId(requestId)
//                         .orElseThrow(() ->
//                                 new ResponseStatusException(
//                                         HttpStatus.NOT_FOUND,
//                                         "Execution request not found."
//                                 ));

//         validateExecutionOwnership(
//                 executionRequest,
//                 currentUser
//         );

//         return toDto(executionRequest);
//     }

//     // -------------------------------------------------
//     // GET EXECUTION HISTORY FOR A TICKET
//     // -------------------------------------------------

//     @Override
//     @Transactional(readOnly = true)
//     public List<ExecutionResponseDto> getTicketExecutions(
//             Long ticketId) {

//         User currentUser = getCurrentUser();

//         requireEmployee(currentUser);

//         Ticket ticket = ticketRepository.findById(ticketId)
//                 .orElseThrow(() -> new ResponseStatusException(
//                         HttpStatus.NOT_FOUND,
//                         "Ticket not found."
//                 ));

//         validateTicketOwnership(ticket, currentUser);

//         return executionRepository
//                 .findByTicket_IdOrderByCreatedAtDesc(ticketId)
//                 .stream()
//                 .map(this::toDto)
//                 .toList();
//     }

//     // -------------------------------------------------
//     // CANCEL EXECUTION REQUEST
//     // -------------------------------------------------

//     @Override
//     @Transactional
//     public ExecutionResponseDto cancelExecutionRequest(
//             String requestId) {

//         User currentUser = getCurrentUser();

//         requireEmployee(currentUser);

//         ExecutionRequest executionRequest =
//                 executionRepository
//                         .findByRequestIdForUpdate(requestId)
//                         .orElseThrow(() ->
//                                 new ResponseStatusException(
//                                         HttpStatus.NOT_FOUND,
//                                         "Execution request not found."
//                                 ));

//         validateExecutionOwnership(
//                 executionRequest,
//                 currentUser
//         );

//         ExecutionStatus currentStatus =
//                 executionRequest.getStatus();
// if (currentStatus != ExecutionStatus.PENDING_APPROVAL
//         && currentStatus != ExecutionStatus.QUEUED
//         && currentStatus != ExecutionStatus.AWAITING_CONSENT) {

//     throw new ResponseStatusException(
//             HttpStatus.CONFLICT,
//             "Only requests that have not started execution can be cancelled."
//     );
// }

//         executionRequest.setStatus(
//                 ExecutionStatus.CANCELLED
//         );

//         executionRequest.setFailureReason(
//                 "Execution request cancelled by the employee."
//         );

//         executionRequest.setCompletedAt(
//                 LocalDateTime.now()
//         );

//         return toDto(
//                 executionRepository.saveAndFlush(
//                         executionRequest
//                 )
//         );
//     }

//     // -------------------------------------------------
//     // EXPIRE OLD PENDING REQUESTS
//     // -------------------------------------------------

//     private void expirePendingRequests(
//             Long ticketId,
//             LocalDateTime now) {

//         List<ExecutionRequest> requests =
//                 executionRepository
//                         .findByTicket_IdOrderByCreatedAtDesc(
//                                 ticketId
//                         );

//         for (ExecutionRequest candidate : requests) {

//            if (candidate.getStatus()
//         != ExecutionStatus.PENDING_APPROVAL
//         && candidate.getStatus()
//         != ExecutionStatus.QUEUED
//         && candidate.getStatus()
//         != ExecutionStatus.AWAITING_CONSENT) {

//     continue;
// }

//             if (candidate.getExpiresAt().isAfter(now)) {
//                 continue;
//             }

//             ExecutionRequest existing =
//                     executionRepository
//                             .findByRequestIdForUpdate(
//                                     candidate.getRequestId()
//                             )
//                             .orElseThrow();

//             boolean stillPending =
//         existing.getStatus()
//                 == ExecutionStatus.PENDING_APPROVAL
//                 || existing.getStatus()
//                 == ExecutionStatus.QUEUED
//                 || existing.getStatus()
//                 == ExecutionStatus.AWAITING_CONSENT;

//             if (stillPending
//                     && !existing.getExpiresAt().isAfter(now)) {

//                 existing.setStatus(
//                         ExecutionStatus.EXPIRED
//                 );

//                 existing.setFailureReason(
//                         "Execution request expired before processing."
//                 );

//                 existing.setCompletedAt(now);

//                 executionRepository.save(existing);
//             }
//         }

//         executionRepository.flush();
//     }

//     // -------------------------------------------------
//     // AUTHENTICATION AND AUTHORIZATION
//     // -------------------------------------------------

//     private User getCurrentUser() {

//         Authentication authentication =
//                 SecurityContextHolder.getContext()
//                         .getAuthentication();

//         if (authentication == null
//                 || !authentication.isAuthenticated()
//                 || !(authentication.getPrincipal()
//                         instanceof CustomUserDetails)) {

//             throw new ResponseStatusException(
//                     HttpStatus.UNAUTHORIZED,
//                     "Authentication is required."
//             );
//         }

//         CustomUserDetails principal =
//                 (CustomUserDetails)
//                         authentication.getPrincipal();

//         return userRepository
//                 .findById(principal.getUser().getId())
//                 .orElseThrow(() ->
//                         new ResponseStatusException(
//                                 HttpStatus.UNAUTHORIZED,
//                                 "Authenticated user not found."
//                         ));
//     }

//     private void requireEmployee(User user) {

//         if (user.getRole() != Role.EMPLOYEE) {

//             throw new ResponseStatusException(
//                     HttpStatus.FORBIDDEN,
//                     "Only employees can access this execution operation."
//             );
//         }
//     }

//     private void validateTicketOwnership(
//             Ticket ticket,
//             User user) {

//         if (!ticket.getCreatedBy()
//                 .getId()
//                 .equals(user.getId())) {

//             throw new ResponseStatusException(
//                     HttpStatus.NOT_FOUND,
//                     "Ticket not found."
//             );
//         }
//     }

//     private void validateExecutionOwnership(
//             ExecutionRequest request,
//             User user) {

//         requireEmployee(user);

//         if (!request.getRequestedBy()
//                 .getId()
//                 .equals(user.getId())) {

//             throw new ResponseStatusException(
//                     HttpStatus.NOT_FOUND,
//                     "Execution request not found."
//             );
//         }
//     }

//     private void validateTicketStatus(Ticket ticket) {

//         if (ticket.getStatus() == Status.RESOLVED
//                 || ticket.getStatus() == Status.CLOSED) {

//             throw new ResponseStatusException(
//                     HttpStatus.CONFLICT,
//                     "Execution cannot be requested for a resolved or closed ticket."
//             );
//         }
//     }

//     private ExecutionAction parseAction(String action) {

//         if (action == null || action.isBlank()) {

//             throw new ResponseStatusException(
//                     HttpStatus.BAD_REQUEST,
//                     "An execution action is required."
//             );
//         }

//         try {

//             return ExecutionAction.valueOf(
//                     action.trim()
//                             .toUpperCase(Locale.ROOT)
//                             .replace(' ', '_')
//             );

//         } catch (IllegalArgumentException exception) {

//             throw new ResponseStatusException(
//                     HttpStatus.BAD_REQUEST,
//                     "The requested action is not supported."
//             );
//         }
//     }

//     // -------------------------------------------------
//     // ENTITY TO DTO
//     // -------------------------------------------------

//     private ExecutionResponseDto toDto(
//             ExecutionRequest request) {

//         return ExecutionResponseDto.builder()
//                 .requestId(request.getRequestId())
//                 .ticketId(request.getTicket().getId())
//                 .deviceId(request.getDevice().getDeviceId())
//                 .deviceName(request.getDevice().getDeviceName())
//                 .action(request.getAction().name())
//                 .riskLevel(request.getRiskLevel())
//                 .status(request.getStatus())
//                 .requiresApproval(request.isRequiresApproval())
//                 .requiresAdmin(request.isRequiresAdmin())
//                 .approvalGranted(request.isApprovalGranted())
//                 .userConsent(request.isUserConsent())
//                 .issueResolved(request.isIssueResolved())
//                 .requestedBy(request.getRequestedBy().getId())
//                 .approvedBy(
//                         request.getApprovedBy() == null
//                                 ? null
//                                 : request.getApprovedBy().getId()
//                 )
//                 .executionResult(request.getExecutionResult())
//                 .verificationResult(request.getVerificationResult())
//                 .failureReason(request.getFailureReason())
//                 .approvalNotes(request.getApprovalNotes())
//                 .createdAt(request.getCreatedAt())
//                 .updatedAt(request.getUpdatedAt())
//                 .approvedAt(request.getApprovedAt())
//                 .consentAt(request.getConsentAt())
//                 .startedAt(request.getStartedAt())
//                 .completedAt(request.getCompletedAt())
//                 .verifiedAt(request.getVerifiedAt())
//                 .expiresAt(request.getExpiresAt())
//                 .build();
//     }
// }


package com.ticketmanagement.service.impl;

import com.ticketmanagement.dto.ActionExecutionRequest;
import com.ticketmanagement.dto.ExecutionResponseDto;

import com.ticketmanagement.entity.EndpointDevice;
import com.ticketmanagement.entity.ExecutionAction;
import com.ticketmanagement.entity.ExecutionRequest;
import com.ticketmanagement.entity.ExecutionStatus;
import com.ticketmanagement.entity.Role;
import com.ticketmanagement.entity.Status;
import com.ticketmanagement.entity.Ticket;
import com.ticketmanagement.entity.User;

import com.ticketmanagement.repository.EndpointDeviceRepository;
import com.ticketmanagement.repository.ExecutionRequestRepository;
import com.ticketmanagement.repository.TicketRepository;
import com.ticketmanagement.repository.UserRepository;

import com.ticketmanagement.security.CustomUserDetails;
import com.ticketmanagement.service.ExecutionService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ExecutionServiceImpl implements ExecutionService {

    private final ExecutionRequestRepository executionRepository;
    private final EndpointDeviceRepository deviceRepository;
    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;

    private final com.ticketmanagement.service.RemediationPolicyService remediationPolicy;

    private static final long REQUEST_EXPIRY_MINUTES = 30;

    private static final Set<ExecutionStatus> ACTIVE_STATUSES =
            EnumSet.of(
                    ExecutionStatus.PENDING_APPROVAL,
                    ExecutionStatus.QUEUED,
                    ExecutionStatus.AWAITING_CONSENT,
                    ExecutionStatus.EXECUTING,
                    ExecutionStatus.AWAITING_VERIFICATION
            );

    // -------------------------------------------------
    // CREATE EXECUTION REQUEST
    // -------------------------------------------------

    @Override
    @Transactional
    public ExecutionResponseDto createExecutionRequest(
            ActionExecutionRequest request) {

        User employee = getCurrentUser();

        requireEmployee(employee);

        Ticket ticket = ticketRepository
                .findByIdForUpdate(request.getTicketId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Ticket not found."
                ));

        validateTicketOwnership(ticket, employee);

        validateTicketStatus(ticket);

        EndpointDevice device = deviceRepository
                .findByDeviceIdAndUser_Id(
                        request.getDeviceId().trim(),
                        employee.getId()
                )
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Registered device not found."
                ));

        if (!device.isActive()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "The selected endpoint device is inactive."
            );
        }

        ExecutionAction action =
                parseAction(request.getAction());

        if (action.isRemediation()
                && !remediationPolicy.isRemediationEnabled()) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Endpoint remediation is disabled by the administrator."
            );
        }

        LocalDateTime now = LocalDateTime.now();

        expirePendingRequests(ticket.getId(), now);

        boolean existingRequest =
                executionRepository.existsByTicket_IdAndStatusIn(
                        ticket.getId(),
                        ACTIVE_STATUSES
                );

        if (existingRequest) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An active execution request already exists for this ticket."
            );
        }

        ExecutionStatus initialStatus =
                action.isRequiresApproval()
                        ? ExecutionStatus.PENDING_APPROVAL
                        : ExecutionStatus.QUEUED;

        ExecutionRequest executionRequest =
                ExecutionRequest.builder()
                        .requestId(UUID.randomUUID().toString())
                        .ticket(ticket)
                        .device(device)
                        .requestedBy(employee)
                        .action(action)
                        .riskLevel(action.getRiskLevel())
                        .requiresApproval(
                                action.isRequiresApproval()
                        )
                        .requiresAdmin(
                                action.isRequiresAdmin()
                        )
                        .approvalGranted(false)
                        .userConsent(false)
                        .issueResolved(false)
                        .status(initialStatus)
                        .expiresAt(
                                now.plusMinutes(
                                        REQUEST_EXPIRY_MINUTES
                                )
                        )
                        .build();

        ExecutionRequest savedRequest =
                executionRepository.saveAndFlush(
                        executionRequest
                );

        return toDto(savedRequest);
    }

    // -------------------------------------------------
    // GET SINGLE EXECUTION REQUEST
    // -------------------------------------------------

    @Override
    @Transactional(readOnly = true)
    public ExecutionResponseDto getExecutionRequest(
            String requestId) {

        User currentUser = getCurrentUser();

        ExecutionRequest executionRequest =
                executionRepository.findByRequestId(requestId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Execution request not found."
                                ));

        validateExecutionOwnership(
                executionRequest,
                currentUser
        );

        return toDto(executionRequest);
    }

    // -------------------------------------------------
    // GET EXECUTION HISTORY FOR A TICKET
    // -------------------------------------------------

    @Override
    @Transactional(readOnly = true)
    public List<ExecutionResponseDto> getTicketExecutions(
            Long ticketId) {

        User currentUser = getCurrentUser();

        requireEmployee(currentUser);

        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Ticket not found."
                ));

        validateTicketOwnership(ticket, currentUser);

        return executionRepository
                .findByTicket_IdOrderByCreatedAtDesc(ticketId)
                .stream()
                .map(this::toDto)
                .toList();
    }

    // -------------------------------------------------
    // CANCEL EXECUTION REQUEST
    // -------------------------------------------------

    @Override
    @Transactional
    public ExecutionResponseDto cancelExecutionRequest(
            String requestId) {

        User currentUser = getCurrentUser();

        requireEmployee(currentUser);

        ExecutionRequest executionRequest =
                executionRepository
                        .findByRequestIdForUpdate(requestId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Execution request not found."
                                ));

        validateExecutionOwnership(
                executionRequest,
                currentUser
        );

        ExecutionStatus currentStatus =
                executionRequest.getStatus();

        if (currentStatus != ExecutionStatus.PENDING_APPROVAL
                && currentStatus != ExecutionStatus.QUEUED
                && currentStatus != ExecutionStatus.AWAITING_CONSENT) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only requests that have not started execution can be cancelled."
            );
        }

        executionRequest.setStatus(
                ExecutionStatus.CANCELLED
        );

        executionRequest.setFailureReason(
                "Execution request cancelled by the employee."
        );

        executionRequest.setCompletedAt(
                LocalDateTime.now()
        );

        return toDto(
                executionRepository.saveAndFlush(
                        executionRequest
                )
        );
    }

    // -------------------------------------------------
    // EXPIRE OLD PENDING REQUESTS
    // -------------------------------------------------

    private void expirePendingRequests(
            Long ticketId,
            LocalDateTime now) {

        List<ExecutionRequest> requests =
                executionRepository
                        .findByTicket_IdOrderByCreatedAtDesc(
                                ticketId
                        );

        for (ExecutionRequest candidate : requests) {

            if (candidate.getStatus()
                    != ExecutionStatus.PENDING_APPROVAL
                    && candidate.getStatus()
                    != ExecutionStatus.QUEUED
                    && candidate.getStatus()
                    != ExecutionStatus.AWAITING_CONSENT) {

                continue;
            }

            if (candidate.getExpiresAt().isAfter(now)) {

                continue;
            }

            ExecutionRequest existing =
                    executionRepository
                            .findByRequestIdForUpdate(
                                    candidate.getRequestId()
                            )
                            .orElseThrow();

            boolean stillPending =
                    existing.getStatus()
                            == ExecutionStatus.PENDING_APPROVAL
                            || existing.getStatus()
                            == ExecutionStatus.QUEUED
                            || existing.getStatus()
                            == ExecutionStatus.AWAITING_CONSENT;

            if (stillPending
                    && !existing.getExpiresAt().isAfter(now)) {

                existing.setStatus(
                        ExecutionStatus.EXPIRED
                );

                existing.setFailureReason(
                        "Execution request expired before processing."
                );

                existing.setCompletedAt(now);

                executionRepository.save(existing);
            }
        }

        executionRepository.flush();
    }

    // -------------------------------------------------
    // AUTHENTICATION AND AUTHORIZATION
    // -------------------------------------------------

    private User getCurrentUser() {

        Authentication authentication =
                SecurityContextHolder.getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || !(authentication.getPrincipal()
                        instanceof CustomUserDetails)) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication is required."
            );
        }

        CustomUserDetails principal =
                (CustomUserDetails)
                        authentication.getPrincipal();

        return userRepository
                .findById(principal.getUser().getId())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.UNAUTHORIZED,
                                "Authenticated user not found."
                        ));
    }

    private void requireEmployee(User user) {

        if (user.getRole() != Role.EMPLOYEE) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only employees can access this execution operation."
            );
        }
    }

    private void validateTicketOwnership(
            Ticket ticket,
            User user) {

        if (!ticket.getCreatedBy()
                .getId()
                .equals(user.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Ticket not found."
            );
        }
    }

    private void validateExecutionOwnership(
            ExecutionRequest request,
            User user) {

        requireEmployee(user);

        if (!request.getRequestedBy()
                .getId()
                .equals(user.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Execution request not found."
            );
        }
    }

    private void validateTicketStatus(Ticket ticket) {

        if (ticket.getStatus() == Status.RESOLVED
                || ticket.getStatus() == Status.CLOSED) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Execution cannot be requested for a resolved or closed ticket."
            );
        }
    }

    private ExecutionAction parseAction(String action) {

        if (action == null || action.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "An execution action is required."
            );
        }

        try {

            return ExecutionAction.valueOf(
                    action.trim()
                            .toUpperCase(Locale.ROOT)
                            .replace(' ', '_')
            );

        } catch (IllegalArgumentException exception) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "The requested action is not supported."
            );
        }
    }

    // -------------------------------------------------
    // ENTITY TO DTO
    // Reusable by the endpoint communication service.
    // -------------------------------------------------

    public ExecutionResponseDto toDto(
            ExecutionRequest request) {

        return ExecutionResponseDto.builder()
                .requestId(request.getRequestId())
                .ticketId(request.getTicket().getId())
                .deviceId(request.getDevice().getDeviceId())
                .deviceName(request.getDevice().getDeviceName())
                .action(request.getAction().name())
                .riskLevel(request.getRiskLevel())
                .status(request.getStatus())
                .requiresApproval(request.isRequiresApproval())
                .requiresAdmin(request.isRequiresAdmin())
                .approvalGranted(request.isApprovalGranted())
                .userConsent(request.isUserConsent())
                .issueResolved(request.isIssueResolved())
                .requestedBy(request.getRequestedBy().getId())
                .approvedBy(
                        request.getApprovedBy() == null
                                ? null
                                : request.getApprovedBy().getId()
                )
                .executionResult(request.getExecutionResult())
                .verificationResult(request.getVerificationResult())
                .failureReason(request.getFailureReason())
                .approvalNotes(request.getApprovalNotes())
                .createdAt(request.getCreatedAt())
                .updatedAt(request.getUpdatedAt())
                .approvedAt(request.getApprovedAt())
                .consentAt(request.getConsentAt())
                .startedAt(request.getStartedAt())
                .completedAt(request.getCompletedAt())
                .verifiedAt(request.getVerifiedAt())
                .expiresAt(request.getExpiresAt())
                .build();
    }
}