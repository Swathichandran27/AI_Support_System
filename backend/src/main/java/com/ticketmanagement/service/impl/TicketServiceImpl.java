package com.ticketmanagement.service.impl;

import com.ticketmanagement.dto.*;
import com.ticketmanagement.entity.*;
import com.ticketmanagement.exception.ResourceNotFoundException;
import com.ticketmanagement.mapper.DtoMapper;
import com.ticketmanagement.repository.ExecutionRequestRepository;
import com.ticketmanagement.repository.TicketHistoryRepository;
import com.ticketmanagement.repository.TicketRepository;
import com.ticketmanagement.repository.UserRepository;
import com.ticketmanagement.security.CustomUserDetails;
import com.ticketmanagement.service.AIAssistanceService;
import com.ticketmanagement.service.TicketService;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class TicketServiceImpl implements TicketService {

    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;
    private final TicketHistoryRepository ticketHistoryRepository;
    private final ExecutionRequestRepository executionRequestRepository;
    private final DtoMapper dtoMapper;
    private final AIAssistanceService aiAssistanceService;

    private static final Set<ExecutionStatus> ACTIVE_EXECUTION_STATUSES =
            EnumSet.of(
                    ExecutionStatus.PENDING_APPROVAL,
                    ExecutionStatus.QUEUED,
                    ExecutionStatus.AWAITING_CONSENT,
                    ExecutionStatus.EXECUTING,
                    ExecutionStatus.AWAITING_VERIFICATION
            );

    // =====================================================
    // AUTHENTICATION AND AUTHORIZATION
    // =====================================================

    private User getAuthenticatedUser() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || !(authentication.getPrincipal()
                instanceof CustomUserDetails)) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required"
            );
        }

        return userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user not found"
                ));
    }

    private void requireSupport(User user) {

        if (user.getRole() != Role.SUPPORT || !user.isActive()) {

            throw new AccessDeniedException(
                    "Only support engineers can perform this operation"
            );
        }
    }

    private void requireTicketAccess(Ticket ticket, User user) {

        if (user.getRole() == Role.SUPPORT && user.isActive()) {
            return;
        }

        if (user.getRole() == Role.EMPLOYEE
                && ticket.getCreatedBy() != null
                && ticket.getCreatedBy().getId().equals(user.getId())) {

            return;
        }

        throw new AccessDeniedException(
                "You do not have access to this ticket"
        );
    }

    private void requireAssignedEngineer(Ticket ticket, User user) {

        requireSupport(user);

        if (ticket.getAssignedTo() == null
                || !ticket.getAssignedTo().getId().equals(user.getId())) {

            throw new AccessDeniedException(
                    "Only the assigned support engineer can perform this operation"
            );
        }
    }

    private Ticket findTicket(Long id) {

        return ticketRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Ticket not found"));
    }

    private Ticket findTicketForUpdate(Long id) {

        return ticketRepository.findByIdForUpdate(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Ticket not found"));
    }

    private boolean isFinished(Ticket ticket) {

        return ticket.getStatus() == Status.RESOLVED
                || ticket.getStatus() == Status.CLOSED;
    }

    private void requireActiveTicket(Ticket ticket) {

        if (isFinished(ticket)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Ticket is already resolved or closed"
            );
        }
    }

    private boolean hasActiveExecution(Long ticketId) {

        return executionRequestRepository.existsByTicket_IdAndStatusIn(
                ticketId,
                ACTIVE_EXECUTION_STATUSES
        );
    }

    private boolean hasExecutionHistory(Long ticketId) {

        return !executionRequestRepository
                .findByTicket_IdOrderByCreatedAtDesc(ticketId)
                .isEmpty();
    }

    private void requireNoActiveExecution(Ticket ticket) {

        if (hasActiveExecution(ticket.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Ticket has an active execution request. "
                            + "Complete or cancel the request first."
            );
        }
    }

    // =====================================================
    // TICKET CREATION
    // =====================================================

    @Override
    @Transactional
    public TicketDto createTicket(TicketCreateRequest request) {

        User currentUser = getAuthenticatedUser();

        Ticket ticket = Ticket.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .category(request.getCategory() != null
                        ? request.getCategory() : Category.OTHER)
                .priority(request.getPriority() != null
                        ? request.getPriority() : Priority.MEDIUM)
                .status(Status.OPEN)
                .createdBy(currentUser)
                .attachmentUrl(request.getAttachmentUrl())
                .forceCreate(request.getForceCreate())
                .build();

        // STEP 1: Knowledge and Analysis Agents

        aiAssistanceService.predictCategoryAndPriority(ticket);

        if (Boolean.FALSE.equals(ticket.getCreateTicketNeeded())
                && !Boolean.TRUE.equals(ticket.getForceCreate())) {

            log.info(
                    "Knowledge match found. Ticket creation suppressed."
            );

            return TicketDto.builder()
                    .title(ticket.getTitle())
                    .description(ticket.getDescription())
                    .knowledgeMatchFound(true)
                    .knowledgeSolution(ticket.getKnowledgeSolution())
                    .knowledgeSimilarity(ticket.getKnowledgeSimilarity())
                    .knowledgeDocId(ticket.getKnowledgeDocId())
                    .build();
        }

        // STEP 2: Persist ticket and calculate SLA

        ticket.setSlaDueAt(
                calculateSlaDueAt(
                        LocalDateTime.now(),
                        ticket.getPriority()
                )
        );

        ticket = ticketRepository.save(ticket);

        log.info("Ticket created: {}", ticket.getId());

        aiAssistanceService.indexTicket(ticket);

        // Duplicate and master incident processing

        Long rawMasterId = ticket.getDuplicateOfTicketId();

        if (rawMasterId == null) {

            rawMasterId = ticket.getPossibleDuplicateOfTicketId();
        }

        if (rawMasterId != null) {

            Long rootMasterId = resolveRootMasterId(rawMasterId);

            if (rootMasterId != null
                    && !rootMasterId.equals(ticket.getId())) {

                if (Boolean.TRUE.equals(ticket.getIsDuplicate())) {

                    ticket.setDuplicateOfTicketId(rootMasterId);
                }

                ticketRepository.findById(rootMasterId)
                        .ifPresent(masterTicket ->
                                refreshMasterIncident(
                                        masterTicket,
                                        currentUser
                                ));
            }
        }

        String historyMessage;

        if (Boolean.TRUE.equals(ticket.getIsDuplicate())) {

            historyMessage =
                    "Ticket Created (AI Auto-linked as Duplicate of Ticket #"
                            + ticket.getDuplicateOfTicketId() + ")";

        } else if (ticket.getPossibleDuplicateOfTicketId() != null) {

            historyMessage =
                    "Ticket Created (Flagged for Human Review: "
                            + "Possible Duplicate of Ticket #"
                            + ticket.getPossibleDuplicateOfTicketId()
                            + ")";

        } else if (Boolean.TRUE.equals(ticket.getNeedsHumanReview())) {

            historyMessage =
                    "Ticket Created (Flagged for Human Review)";

        } else {

            historyMessage =
                    "Ticket Created (Analyzed by Agent 2)";
        }

        logHistory(ticket, historyMessage, currentUser);

        // STEP 3: Resolution Agent recommendation

        ResolutionContext context = buildResolutionContext(ticket);

        ticket.setResolutionContext(context);

        ResolutionResultDto resolutionResult =
                aiAssistanceService.resolveTicket(context);

        ticket.setResolutionResult(resolutionResult);

        if (resolutionResult != null
                && Boolean.TRUE.equals(
                        resolutionResult.getAutomationAllowed())
                && "AUTOMATE".equals(
                        resolutionResult.getDecision())) {

            logHistory(
                    ticket,
                    "AI proposed an automation candidate. "
                            + "Authorized execution and outcome verification "
                            + "are required.",
                    currentUser
            );
        }

        // STEP 4: Routing Agent
        // AI recommendations never directly resolve tickets.

        processRoutingForTicket(ticket);

        return dtoMapper.toTicketDto(ticket);
    }

    // =====================================================
    // RESOLUTION AGENT
    // =====================================================

    private ResolutionContext buildResolutionContext(Ticket ticket) {

        boolean kbFound =
                ticket.getKnowledgeDocId() != null
                        || (ticket.getKnowledgeSimilarity() != null
                        && ticket.getKnowledgeSimilarity() >= 0.80)
                        || (ticket.getKnowledgeSolution() != null
                        && !ticket.getKnowledgeSolution().isEmpty());

        boolean kbFailed =
                Boolean.TRUE.equals(ticket.getForceCreate())
                        && (kbFound
                        || ticket.getKnowledgeSolution() != null);

        boolean kbRelevant = kbFound && !kbFailed;

        return ResolutionContext.builder()
                .ticketId(ticket.getId())
                .issue(ticket.getDescription())
                .category(ticket.getCategory() != null
                        ? formatEnumString(ticket.getCategory().name())
                        : null)
                .priority(ticket.getPriority() != null
                        ? formatEnumString(ticket.getPriority().name())
                        : null)
                .knowledgeSolutionFound(kbFound)
                .knowledgeSolutionRelevant(kbRelevant)
                .similarityScore(ticket.getKnowledgeSimilarity())
                .previousResolution(ticket.getKnowledgeSolution())
                .previousResolutionFailed(kbFailed)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public ResolutionResultDto resolveTicket(Long ticketId) {

        User currentUser = getAuthenticatedUser();

        Ticket ticket = findTicket(ticketId);

        requireTicketAccess(ticket, currentUser);

        return aiAssistanceService.resolveTicket(
                buildResolutionContext(ticket)
        );
    }

    // =====================================================
    // ROUTING AGENT
    // =====================================================

    @Override
    @Transactional
    public TicketDto runRouting(Long ticketId) {

        User currentUser = getAuthenticatedUser();

        Ticket ticket = findTicketForUpdate(ticketId);

        requireTicketAccess(ticket, currentUser);

        requireActiveTicket(ticket);

        requireNoActiveExecution(ticket);

        processRoutingForTicket(ticket);

        return dtoMapper.toTicketDto(ticket);
    }

    private void processRoutingForTicket(Ticket ticket) {

        if (ticket == null || ticket.getId() == null
                || isFinished(ticket)) {

            return;
        }

        // Preserve valid existing engineer assignments.

        if (ticket.getAssignedTo() != null) {

            User assignedEngineer = userRepository
                    .findById(ticket.getAssignedTo().getId())
                    .orElse(null);

            if (assignedEngineer != null
                    && assignedEngineer.getRole() == Role.SUPPORT
                    && assignedEngineer.isActive()) {

                RoutingResultDto existingRouting =
                        RoutingResultDto.builder()
                                .ticketId(ticket.getId())
                                .assignedTeam(
                                        assignedEngineer.getDepartment() != null
                                                ? assignedEngineer.getDepartment()
                                                .getDepartmentName()
                                                : "General IT Support")
                                .assignedEngineer(
                                        Map.of(
                                                "engineerId",
                                                assignedEngineer.getId(),
                                                "name",
                                                assignedEngineer.getName()))
                                .routingDecision("ALREADY_ASSIGNED")
                                .assignmentStatus("UNCHANGED")
                                .requiresEscalation(false)
                                .reason("Ticket is already assigned to an engineer.")
                                .build();

                ticket.setRoutingResult(existingRouting);

                return;
            }

            // Remove an invalid existing assignment.

            ticket.setAssignedTo(null);
            ticket.setStatus(Status.OPEN);

            ticketRepository.save(ticket);

            logHistory(
                    ticket,
                    "Invalid engineer assignment removed",
                    getAuthenticatedUser()
            );
        }

        RoutingContextRequest routingRequest =
                RoutingContextRequest.builder()
                        .ticketId(ticket.getId())
                        .title(ticket.getTitle())
                        .description(ticket.getDescription())
                        .category(ticket.getCategory() != null
                                ? ticket.getCategory().name()
                                : "OTHER")
                        .priority(ticket.getPriority() != null
                                ? ticket.getPriority().name()
                                : "MEDIUM")

                        // Java validates and persists the assignment.
                        .executeAssignment(false)
                        .build();

        RoutingResultDto routingResult =
                aiAssistanceService.routeTicket(routingRequest);

        ticket.setRoutingResult(routingResult);

        if (routingResult == null) {
            return;
        }

        Map<String, Object> engineerMap =
                routingResult.getAssignedEngineer() != null
                        ? routingResult.getAssignedEngineer()
                        : routingResult.getSelectedEngineer();

        if (engineerMap == null) {
            return;
        }

        Long engineerId = parseEngineerId(
                engineerMap.get("engineerId")
        );

        User engineer = engineerId != null
                ? userRepository.findById(engineerId).orElse(null)
                : null;

        // Never assign a hardcoded or invalid engineer.

        if (engineer == null
                || engineer.getRole() != Role.SUPPORT
                || !engineer.isActive()) {

            log.warn(
                    "Routing returned an invalid engineer for ticket #{}",
                    ticket.getId()
            );

            ticket.setRoutingResult(
                    RoutingResultDto.builder()
                            .ticketId(ticket.getId())
                            .routingDecision("ESCALATE")
                            .assignmentStatus("UNASSIGNED")
                            .requiresEscalation(true)
                            .reason("No valid support engineer was selected.")
                            .build()
            );

            return;
        }

        if (Boolean.TRUE.equals(routingResult.getRequiresEscalation())) {

            return;
        }

        ticket.setAssignedTo(engineer);
        ticket.setStatus(Status.ASSIGNED);

        ticketRepository.save(ticket);

        RoutingResultDto confirmedRouting =
                RoutingResultDto.builder()
                        .ticketId(ticket.getId())
                        .assignedTeam(
                                engineer.getDepartment() != null
                                        ? engineer.getDepartment()
                                        .getDepartmentName()
                                        : "General IT Support")
                        .assignedEngineer(
                                Map.of(
                                        "engineerId", engineer.getId(),
                                        "name", engineer.getName()))
                        .routingDecision("ASSIGNED")
                        .assignmentStatus("ASSIGNED")
                        .requiresEscalation(false)
                        .reason("Engineer assignment validated by backend.")
                        .build();

        ticket.setRoutingResult(confirmedRouting);

        logHistory(
                ticket,
                "Auto-routed & Assigned to " + engineer.getName(),
                getAuthenticatedUser()
        );

        try {

            RoutingConfirmationDto notification =
                    aiAssistanceService.notifyRouting(confirmedRouting);

            ticket.setRoutingNotification(notification);

        } catch (Exception ex) {

            log.warn(
                    "Routing notification failed for ticket #{}",
                    ticket.getId()
            );
        }
    }

    private Long parseEngineerId(Object value) {

        if (value == null) {
            return null;
        }

        try {

            Long id = Long.valueOf(value.toString());

            return id > 0 ? id : null;

        } catch (NumberFormatException ex) {

            return null;
        }
    }

    // =====================================================
    // TICKET RETRIEVAL
    // =====================================================

    @Override
    @Transactional(readOnly = true)
    public Page<TicketDto> getAllTickets(Pageable pageable) {

        requireSupport(getAuthenticatedUser());

        return ticketRepository.findAll(pageable)
                .map(this::enrichTicketDto);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<TicketDto> getMyTickets(Pageable pageable) {

        User currentUser = getAuthenticatedUser();

        return ticketRepository.findByCreatedBy(
                currentUser,
                pageable
        ).map(this::enrichTicketDto);
    }

    @Override
    @Transactional(readOnly = true)
    public TicketDto getTicketById(Long id) {

        User currentUser = getAuthenticatedUser();

        Ticket ticket = findTicket(id);

        requireTicketAccess(ticket, currentUser);

        // Recommendation only. No execution or status mutation.

        if (!isFinished(ticket)) {

            try {

                ResolutionResultDto resolutionResult =
                        aiAssistanceService.resolveTicket(
                                buildResolutionContext(ticket)
                        );

                ticket.setResolutionResult(resolutionResult);

            } catch (Exception ex) {

                log.warn(
                        "Could not generate recommendation for ticket #{}",
                        id
                );
            }
        }

        return enrichTicketDto(ticket);
    }

    private TicketDto enrichTicketDto(Ticket ticket) {

        TicketDto dto = dtoMapper.toTicketDto(ticket);

        if (dto == null) {
            return null;
        }

        User currentUser = getAuthenticatedUser();

        List<Ticket> childTickets =
                ticketRepository.findByDuplicateOfTicketId(
                        ticket.getId()
                );

        if (!childTickets.isEmpty()) {

            dto.setIsMasterIncident(true);
            dto.setAffectedUsersCount(childTickets.size() + 1);

            // Employees must not receive other employees'
            // complete ticket details through linked tickets.

            dto.setLinkedTickets(
                    childTickets.stream()
                            .filter(child ->
                                    currentUser.getRole() == Role.SUPPORT
                                            || child.getCreatedBy().getId()
                                            .equals(currentUser.getId()))
                            .map(dtoMapper::toTicketDto)
                            .toList()
            );

        } else {

            dto.setAffectedUsersCount(1);
        }

        Long masterId = ticket.getDuplicateOfTicketId() != null
                ? ticket.getDuplicateOfTicketId()
                : ticket.getPossibleDuplicateOfTicketId();

        if (masterId != null) {

            ticketRepository.findById(masterId)
                    .filter(master ->
                            currentUser.getRole() == Role.SUPPORT
                                    || master.getCreatedBy().getId()
                                    .equals(currentUser.getId()))
                    .ifPresent(master ->
                            dto.setMasterTicketTitle(master.getTitle()));
        }

        return dto;
    }

    // =====================================================
    // MANUAL TICKET ASSIGNMENT
    // =====================================================

    @Override
    @Transactional
    public TicketDto assignTicket(Long id, Long assignedToId) {

        User currentUser = getAuthenticatedUser();

        requireSupport(currentUser);

        Ticket ticket = findTicketForUpdate(id);

        requireActiveTicket(ticket);

        requireNoActiveExecution(ticket);

        User assignedTo = userRepository.findById(assignedToId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Support engineer not found"
                        ));

        if (assignedTo.getRole() != Role.SUPPORT
                || !assignedTo.isActive()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Tickets can only be assigned to support engineers"
            );
        }

        ticket.setAssignedTo(assignedTo);
        ticket.setStatus(Status.ASSIGNED);

        ticket = ticketRepository.save(ticket);

        logHistory(
                ticket,
                "Assigned to " + assignedTo.getName(),
                currentUser
        );

        return dtoMapper.toTicketDto(ticket);
    }

    // =====================================================
    // TICKET STATUS MANAGEMENT
    // =====================================================

    @Override
    @Transactional
    public TicketDto updateTicketStatus(Long id, Status status) {

        User currentUser = getAuthenticatedUser();

        requireSupport(currentUser);

        Ticket ticket = findTicketForUpdate(id);

        requireAssignedEngineer(ticket, currentUser);

        requireNoActiveExecution(ticket);

        if (status == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Ticket status is required"
            );
        }

        Status currentStatus = ticket.getStatus();

        if (currentStatus == status) {

            return dtoMapper.toTicketDto(ticket);
        }

        // Resolution must happen through manual resolution
        // notes or verified endpoint remediation.

        if (status == Status.RESOLVED) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Use manual resolution notes or outcome verification "
                            + "to resolve this ticket"
            );
        }

        boolean allowedTransition = switch (currentStatus) {

            case OPEN ->
                    status == Status.ASSIGNED
                            || status == Status.IN_PROGRESS;

            case ASSIGNED ->
                    status == Status.IN_PROGRESS;

            case IN_PROGRESS ->
                    status == Status.ASSIGNED;

            case RESOLVED ->
                    status == Status.CLOSED;

            case CLOSED -> false;
        };

        if (!allowedTransition) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Invalid ticket status transition: "
                            + currentStatus + " -> " + status
            );
        }

        ticket.setStatus(status);

        ticket = ticketRepository.save(ticket);

        logHistory(
                ticket,
                "Status updated from "
                        + currentStatus + " to " + status,
                currentUser
        );

        return dtoMapper.toTicketDto(ticket);
    }

    // =====================================================
    // MANUAL HUMAN RESOLUTION
    // =====================================================

    @Override
    @Transactional
    public TicketDto addResolutionNotes(Long id, String notes) {

        User currentUser = getAuthenticatedUser();

        requireSupport(currentUser);

        Ticket ticket = findTicketForUpdate(id);

        requireAssignedEngineer(ticket, currentUser);

        requireActiveTicket(ticket);

        requireNoActiveExecution(ticket);

        String cleanNotes = parseResolutionNotes(notes);

        if (cleanNotes.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Resolution notes are required"
            );
        }

        if (cleanNotes.length() > 10000) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Resolution notes are too long"
            );
        }

        ticket.setResolutionNotes(cleanNotes);
        ticket.setStatus(Status.RESOLVED);

        ticket = ticketRepository.save(ticket);

        logHistory(
                ticket,
                "Manually resolved by assigned support engineer",
                currentUser
        );

        // Preserve existing indexing behaviour.
        // This is manual resolution, not verified AI execution.

        try {

            aiAssistanceService.indexTicket(ticket);

        } catch (Exception ex) {

            log.warn(
                    "Failed to index resolved ticket #{}",
                    id
            );
        }

        resolveLinkedDuplicates(
                ticket,
                cleanNotes,
                currentUser
        );

        return enrichTicketDto(ticket);
    }

    private String parseResolutionNotes(String notes) {

        if (notes == null) {
            return "";
        }

        String cleanNotes = notes.trim();

        try {

            ObjectMapper mapper = new ObjectMapper();

            if (cleanNotes.startsWith("{")
                    || cleanNotes.startsWith("\"")) {

                JsonNode node = mapper.readTree(cleanNotes);

                if (node.isTextual()) {

                    return node.asText().trim();
                }

                if (node.isObject()
                        && node.has("notes")
                        && node.get("notes").isTextual()) {

                    return node.get("notes").asText().trim();
                }

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid resolution notes"
                );
            }

        } catch (ResponseStatusException ex) {

            throw ex;

        } catch (Exception ex) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid resolution notes format"
            );
        }

        return cleanNotes;
    }

    // =====================================================
    // MASTER INCIDENT AND DUPLICATE MANAGEMENT
    // =====================================================

    private Long resolveRootMasterId(Long targetId) {

        if (targetId == null) {
            return null;
        }

        Set<Long> visited = new HashSet<>();

        Long currentId = targetId;

        while (currentId != null) {

            if (!visited.add(currentId)) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Circular duplicate relationship detected"
                );
            }

            Ticket target = ticketRepository
                    .findById(currentId)
                    .orElse(null);

            if (target == null) {

                return null;
            }

            Long nextId = target.getDuplicateOfTicketId();

            if (nextId == null) {

                return currentId;
            }

            currentId = nextId;
        }

        return null;
    }

    private void refreshMasterIncident(Ticket master, User actor) {

        long duplicateCount =
                ticketRepository.countByDuplicateOfTicketId(
                        master.getId()
                );

        master.setAffectedUsersCount((int) duplicateCount + 1);

        boolean eligible =
                !Boolean.TRUE.equals(master.getNeedsHumanReview())
                        && master.getPossibleDuplicateOfTicketId() == null
                        && !Boolean.TRUE.equals(master.getIsDuplicate());

        boolean wasMaster =
                Boolean.TRUE.equals(master.getIsMasterIncident());

        master.setIsMasterIncident(
                duplicateCount > 0 && eligible
        );

        if (duplicateCount >= 3
                && eligible
                && !wasMaster
                && !isFinished(master)) {

            Priority oldPriority = master.getPriority();

            Priority newPriority = bumpPriority(oldPriority);

            master.setPriority(newPriority);

            LocalDateTime baseTime = master.getCreatedAt() != null
                    ? master.getCreatedAt()
                    : LocalDateTime.now();

            master.setSlaDueAt(
                    calculateSlaDueAt(baseTime, newPriority)
            );

            logHistory(
                    master,
                    "Escalated to Master Incident ("
                            + duplicateCount
                            + " duplicates). Priority changed from "
                            + oldPriority + " to " + newPriority,
                    actor
            );
        }

        ticketRepository.save(master);
    }

    @Override
    @Transactional
    public TicketDto linkToMasterTicket(Long id, Long masterTicketId) {

        User currentUser = getAuthenticatedUser();

        requireSupport(currentUser);

        Ticket ticket = findTicketForUpdate(id);

        requireActiveTicket(ticket);

        requireNoActiveExecution(ticket);

        Long rootMasterId = resolveRootMasterId(masterTicketId);

        if (rootMasterId == null) {

            throw new ResourceNotFoundException(
                    "Master ticket not found"
            );
        }

        if (rootMasterId.equals(ticket.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A ticket cannot be linked to itself"
            );
        }

        if (ticketRepository.countByDuplicateOfTicketId(id) > 0) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A master ticket with linked duplicates "
                            + "cannot be linked as a duplicate"
            );
        }

        Ticket masterTicket = findTicketForUpdate(rootMasterId);

        requireActiveTicket(masterTicket);

        if (masterTicket.getDuplicateOfTicketId() != null
                || Boolean.TRUE.equals(masterTicket.getIsDuplicate())
                || Boolean.TRUE.equals(masterTicket.getNeedsHumanReview())
                || masterTicket.getPossibleDuplicateOfTicketId() != null) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Selected master ticket is not eligible"
            );
        }

        Long previousMasterId = ticket.getDuplicateOfTicketId();

        ticket.setIsDuplicate(true);
        ticket.setDuplicateOfTicketId(rootMasterId);
        ticket.setPossibleDuplicateOfTicketId(null);
        ticket.setNeedsHumanReview(false);
        ticket.setIsMasterIncident(false);

        ticket = ticketRepository.saveAndFlush(ticket);

        refreshMasterIncident(masterTicket, currentUser);

        if (previousMasterId != null
                && !previousMasterId.equals(rootMasterId)
                && !previousMasterId.equals(id)) {

            ticketRepository.findById(previousMasterId)
                    .ifPresent(previousMaster ->
                            refreshMasterIncident(
                                    previousMaster,
                                    currentUser
                            ));
        }

        logHistory(
                ticket,
                "Linked as duplicate to Master Ticket #"
                        + rootMasterId,
                currentUser
        );

        logHistory(
                masterTicket,
                "Ticket #" + id + " linked as duplicate",
                currentUser
        );

        return enrichTicketDto(ticket);
    }

    @Override
    @Transactional
    public TicketDto resolveDuplicateReview(
            Long id,
            Boolean confirmed) {

        User currentUser = getAuthenticatedUser();

        requireSupport(currentUser);

        Ticket ticket = findTicketForUpdate(id);

        requireActiveTicket(ticket);

        requireNoActiveExecution(ticket);

        if (confirmed == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Duplicate review decision is required"
            );
        }

        if (Boolean.TRUE.equals(confirmed)) {

            Long rawMasterId = ticket.getPossibleDuplicateOfTicketId();

            if (rawMasterId == null) {

                rawMasterId = ticket.getDuplicateOfTicketId();
            }

            if (rawMasterId == null) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "No duplicate candidate exists"
                );
            }

            return linkToMasterTicket(id, rawMasterId);
        }

        Long previousMasterId = ticket.getDuplicateOfTicketId();

        ticket.setIsDuplicate(false);
        ticket.setDuplicateOfTicketId(null);
        ticket.setPossibleDuplicateOfTicketId(null);
        ticket.setNeedsHumanReview(false);

        ticket = ticketRepository.saveAndFlush(ticket);

        logHistory(
                ticket,
                "Duplicate review rejected. "
                        + "Confirmed as independent incident.",
                currentUser
        );

        refreshMasterIncident(ticket, currentUser);

        if (previousMasterId != null
                && !previousMasterId.equals(id)) {

            ticketRepository.findById(previousMasterId)
                    .ifPresent(previousMaster ->
                            refreshMasterIncident(
                                    previousMaster,
                                    currentUser
                            ));
        }

        return enrichTicketDto(ticket);
    }

    private void resolveLinkedDuplicates(
            Ticket masterTicket,
            String notes,
            User actor) {

        List<Ticket> duplicates =
                ticketRepository.findByDuplicateOfTicketId(
                        masterTicket.getId()
                );

        for (Ticket duplicate : duplicates) {

            Ticket lockedDuplicate =
                    findTicketForUpdate(duplicate.getId());

            if (isFinished(lockedDuplicate)) {
                continue;
            }

            if (!masterTicket.getId().equals(
                    lockedDuplicate.getDuplicateOfTicketId())) {

                continue;
            }

            // Tickets with individual endpoint execution
            // history require separate outcome handling.

            if (hasExecutionHistory(lockedDuplicate.getId())) {

                logHistory(
                        lockedDuplicate,
                        "Master incident resolved. "
                                + "Individual endpoint outcome "
                                + "requires separate review.",
                        actor
                );

                continue;
            }

            lockedDuplicate.setStatus(Status.RESOLVED);

            lockedDuplicate.setResolutionNotes(
                    "Resolved via Master Incident #"
                            + masterTicket.getId()
                            + ": " + notes
            );

            ticketRepository.save(lockedDuplicate);

            logHistory(
                    lockedDuplicate,
                    "Resolved via Master Incident #"
                            + masterTicket.getId(),
                    actor
            );
        }
    }

    // =====================================================
    // TICKET DELETION
    // =====================================================

    @Override
    @Transactional
    public void deleteTicket(Long id) {

        User currentUser = getAuthenticatedUser();

        Ticket ticket = findTicketForUpdate(id);

        requireTicketAccess(ticket, currentUser);

        if (hasExecutionHistory(id)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Ticket cannot be deleted because it contains "
                            + "endpoint execution audit records"
            );
        }

        if (ticketRepository.countByDuplicateOfTicketId(id) > 0) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Master ticket cannot be deleted while "
                            + "linked duplicates exist"
            );
        }

        Long previousMasterId = ticket.getDuplicateOfTicketId();

        ticketHistoryRepository.deleteByTicket(ticket);

        ticketRepository.delete(ticket);

        ticketRepository.flush();

        if (previousMasterId != null
                && !previousMasterId.equals(id)) {

            ticketRepository.findById(previousMasterId)
                    .ifPresent(master ->
                            refreshMasterIncident(
                                    master,
                                    currentUser
                            ));
        }
    }

    // =====================================================
    // SLA AND PRIORITY UTILITIES
    // =====================================================

    private String formatEnumString(String value) {

        if (value == null || value.isEmpty()) {
            return value;
        }

        return value.substring(0, 1).toUpperCase()
                + value.substring(1).toLowerCase();
    }

    private Priority bumpPriority(Priority priority) {

        if (priority == null) {
            return Priority.MEDIUM;
        }

        return switch (priority) {

            case LOW -> Priority.MEDIUM;

            case MEDIUM -> Priority.HIGH;

            case HIGH, CRITICAL -> Priority.CRITICAL;
        };
    }

    private LocalDateTime calculateSlaDueAt(
            LocalDateTime baseTime,
            Priority priority) {

        if (baseTime == null) {

            baseTime = LocalDateTime.now();
        }

        if (priority == null) {

            priority = Priority.MEDIUM;
        }

        return switch (priority) {

            case CRITICAL -> baseTime.plusHours(2);

            case HIGH -> baseTime.plusHours(8);

            case MEDIUM -> baseTime.plusHours(24);

            case LOW -> baseTime.plusHours(72);
        };
    }

    // =====================================================
    // STARTUP DATA AUDIT
    // =====================================================

    @org.springframework.context.event.EventListener(
            org.springframework.boot.context.event.ApplicationReadyEvent.class)
    public void auditContradictoryMasterTickets() {

        List<Ticket> allTickets = ticketRepository.findAll();

        for (Ticket ticket : allTickets) {

            if (Boolean.TRUE.equals(ticket.getIsMasterIncident())
                    && (Boolean.TRUE.equals(ticket.getNeedsHumanReview())
                    || ticket.getPossibleDuplicateOfTicketId() != null
                    || Boolean.TRUE.equals(ticket.getIsDuplicate()))) {

                log.warn(
                        "Contradictory master incident state detected "
                                + "for ticket #{}",
                        ticket.getId()
                );

                ticket.setIsMasterIncident(false);

                ticketRepository.save(ticket);
            }
        }
    }

    // =====================================================
    // TICKET HISTORY
    // =====================================================

    private void logHistory(
            Ticket ticket,
            String action,
            User user) {

        TicketHistory history = TicketHistory.builder()
                .ticket(ticket)
                .action(action)
                .performedBy(user)
                .build();

        ticketHistoryRepository.save(history);
    }
}