package com.ticketmanagement.service.impl;

import com.ticketmanagement.dto.TicketCreateRequest;
import com.ticketmanagement.dto.TicketDto;
import com.ticketmanagement.entity.Category;
import com.ticketmanagement.entity.Priority;
import com.ticketmanagement.entity.Role;
import com.ticketmanagement.entity.Status;
import com.ticketmanagement.entity.Ticket;
import com.ticketmanagement.entity.TicketHistory;
import com.ticketmanagement.entity.User;
import com.ticketmanagement.exception.ResourceNotFoundException;
import com.ticketmanagement.mapper.DtoMapper;
import com.ticketmanagement.repository.TicketHistoryRepository;
import com.ticketmanagement.repository.TicketRepository;
import com.ticketmanagement.repository.UserRepository;
import com.ticketmanagement.service.AIAssistanceService;
import com.ticketmanagement.service.TicketService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class TicketServiceImpl implements TicketService {

    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;
    private final TicketHistoryRepository ticketHistoryRepository;
    private final DtoMapper dtoMapper;
    private final AIAssistanceService aiAssistanceService;

    private User getAuthenticatedUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));
    }

    @Override
    @Transactional
    public TicketDto createTicket(TicketCreateRequest request) {
        User currentUser = getAuthenticatedUser();

        Ticket ticket = Ticket.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .category(request.getCategory() != null ? request.getCategory() : Category.OTHER)
                .priority(request.getPriority() != null ? request.getPriority() : Priority.MEDIUM)
                .status(Status.OPEN)
                .createdBy(currentUser)
                .attachmentUrl(request.getAttachmentUrl())
                .forceCreate(request.getForceCreate())
                .build();

        // ── Knowledge + Analysis Agent orchestration ───────────────────────────
        // This single call enforces the full strict flow internally:
        // Embedding (once) → Knowledge Agent → (if no match) Analysis Agent
        aiAssistanceService.predictCategoryAndPriority(ticket);

        // ── KNOWLEDGE GATE: stop here if a known solution was found ────────────
        // createTicketNeeded == false means the AI service found a knowledge base
        // document with cosine similarity >= 0.80. No ticket should be persisted.
        // If AI found a knowledge-base solution, normally we suppress ticket creation.
        // However, allow callers to force creation (user clicked "Create Ticket
        // Anyway").
        if (Boolean.FALSE.equals(ticket.getCreateTicketNeeded()) && !Boolean.TRUE.equals(ticket.getForceCreate())) {
            log.info("[TicketService] Knowledge match found for '{}'. Suppressing ticket creation. " +
                    "Returning existing solution (docId={}, similarity={}).",
                    ticket.getTitle(), ticket.getKnowledgeDocId(), ticket.getKnowledgeSimilarity());
            return TicketDto.builder()
                    .title(ticket.getTitle())
                    .description(ticket.getDescription())
                    .knowledgeMatchFound(true)
                    .knowledgeSolution(ticket.getKnowledgeSolution())
                    .knowledgeSimilarity(ticket.getKnowledgeSimilarity())
                    .knowledgeDocId(ticket.getKnowledgeDocId())
                    .build();
        } else if (Boolean.FALSE.equals(ticket.getCreateTicketNeeded())
                && Boolean.TRUE.equals(ticket.getForceCreate())) {
            log.info(
                    "[TicketService] Knowledge match found for '{}' but forceCreate=true; continuing with ticket creation.",
                    ticket.getTitle());
            // Proceed with ticket creation. The transient knowledgeSolution remains
            // available on the Ticket DTO
            // so callers can still show the suggested resolution alongside the created
            // ticket if desired.
        }

        // ── Normal ticket creation flow (no knowledge match) ───────────────────
        // SLA Auto-calculation based on priority
        ticket.setSlaDueAt(calculateSlaDueAt(LocalDateTime.now(), ticket.getPriority()));

        ticket = ticketRepository.save(ticket);
        log.info("[TicketService] Ticket created: {}", ticket.getId());
        aiAssistanceService.indexTicket(ticket);

        // Master Incident Escalation & Root Master Linking logic
        Long rawMasterId = ticket.getDuplicateOfTicketId();
        if (rawMasterId == null) {
            rawMasterId = ticket.getPossibleDuplicateOfTicketId();
        }
        if (rawMasterId != null) {
            Long rootMasterId = resolveRootMasterId(rawMasterId);
            if (Boolean.TRUE.equals(ticket.getIsDuplicate())) {
                ticket.setDuplicateOfTicketId(rootMasterId);
            }
            ticketRepository.findById(rootMasterId).ifPresent(masterTicket -> {
                masterTicket.setIsMasterIncident(true);
                long duplicateCount = ticketRepository.countByDuplicateOfTicketId(rootMasterId);
                masterTicket.setAffectedUsersCount((int) duplicateCount + 1);

                boolean isEligibleForMaster = !Boolean.TRUE.equals(masterTicket.getNeedsHumanReview())
                        && masterTicket.getPossibleDuplicateOfTicketId() == null
                        && !Boolean.TRUE.equals(masterTicket.getIsDuplicate());

                if (duplicateCount >= 3 && isEligibleForMaster) {
                    Priority oldPriority = masterTicket.getPriority();
                    Priority newPriority = bumpPriority(oldPriority);
                    masterTicket.setPriority(newPriority);

                    LocalDateTime baseTime = masterTicket.getCreatedAt() != null ? masterTicket.getCreatedAt()
                            : LocalDateTime.now();
                    masterTicket.setSlaDueAt(calculateSlaDueAt(baseTime, newPriority));

                    logHistory(masterTicket,
                            "Escalated to Master Incident (" + duplicateCount
                                     + " duplicates reported). Priority bumped from " + oldPriority + " to "
                                     + newPriority + ". SLA recalculated.",
                            currentUser);
                }
                ticketRepository.save(masterTicket);
            });
        }

        String historyMessage;
        if (Boolean.TRUE.equals(ticket.getIsDuplicate())) {
            historyMessage = "Ticket Created (AI Auto-linked as Duplicate of Ticket #" + ticket.getDuplicateOfTicketId()
                    + ")";
        } else if (ticket.getPossibleDuplicateOfTicketId() != null) {
            historyMessage = "Ticket Created (Flagged for Human Review: Possible Duplicate of Ticket #"
                    + ticket.getPossibleDuplicateOfTicketId() + ")";
        } else if (Boolean.TRUE.equals(ticket.getNeedsHumanReview())) {
            historyMessage = "Ticket Created (Flagged for Human Review)";
        } else {
            historyMessage = "Ticket Created (Analyzed by Agent 2)";
        }

        logHistory(ticket, historyMessage, currentUser);

        // ── STEP 3: ResolutionContext Preparation for downstream Resolution Agent ──
        boolean kbSolutionFound = ticket.getKnowledgeDocId() != null
                || (ticket.getKnowledgeSimilarity() != null && ticket.getKnowledgeSimilarity() >= 0.80)
                || (ticket.getKnowledgeSolution() != null && !ticket.getKnowledgeSolution().isEmpty());
        boolean kbSolutionFailed = Boolean.TRUE.equals(ticket.getForceCreate())
                && (kbSolutionFound || ticket.getKnowledgeSolution() != null);
        boolean kbSolutionRelevant = kbSolutionFound && !kbSolutionFailed;

        com.ticketmanagement.dto.ResolutionContext context = com.ticketmanagement.dto.ResolutionContext.builder()
                .ticketId(ticket.getId())
                .issue(ticket.getDescription())
                .category(ticket.getCategory() != null ? formatEnumString(ticket.getCategory().name()) : null)
                .priority(ticket.getPriority() != null ? formatEnumString(ticket.getPriority().name()) : null)
                .knowledgeSolutionFound(kbSolutionFound)
                .knowledgeSolutionRelevant(kbSolutionRelevant)
                .similarityScore(ticket.getKnowledgeSimilarity())
                .previousResolution(ticket.getKnowledgeSolution())
                .previousResolutionFailed(kbSolutionFailed)
                .build();

        log.info("[ResolutionContext] Preparing ResolutionContext for ticket: {}", ticket.getId());
        log.info("[ResolutionContext] Knowledge solution found: {}", context.isKnowledgeSolutionFound());
        log.info("[ResolutionContext] Knowledge solution relevant: {}", context.isKnowledgeSolutionRelevant());
        log.info("[ResolutionContext] Similarity score: {}", context.getSimilarityScore());
        log.info("[ResolutionContext] ResolutionContext prepared successfully.");

        ticket.setResolutionContext(context);

        com.ticketmanagement.dto.ResolutionResultDto resolutionResult = aiAssistanceService.resolveTicket(context);
        ticket.setResolutionResult(resolutionResult);

        // ── STEP 4: Routing Agent Orchestration ──
        if (resolutionResult != null && Boolean.TRUE.equals(resolutionResult.getAutomationAllowed())
                && "RESOLVED_AUTOMATICALLY".equals(resolutionResult.getDecision())) {
            ticket.setStatus(Status.RESOLVED);
            ticketRepository.save(ticket);
            logHistory(ticket, "Automatically Resolved by Agent 4", currentUser);
        } else {
            processRoutingForTicket(ticket);
        }

        return dtoMapper.toTicketDto(ticket);
    }

    @Override
    @Transactional
    public TicketDto runRouting(Long ticketId) {
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));

        processRoutingForTicket(ticket);
        return dtoMapper.toTicketDto(ticket);
    }

    private void processRoutingForTicket(Ticket ticket) {
        if (ticket == null || ticket.getId() == null) return;

        // CASE 4: Ticket already assigned -> do not overwrite assignedTo
        if (ticket.getAssignedTo() != null) {
            log.info("[TicketService] Ticket #{} is already assigned to {}. Skipping routing reassignment.",
                    ticket.getId(), ticket.getAssignedTo().getName());
            com.ticketmanagement.dto.RoutingResultDto existingRouting = com.ticketmanagement.dto.RoutingResultDto.builder()
                    .ticketId(ticket.getId())
                    .assignedTeam(ticket.getAssignedTo().getDepartment() != null ? ticket.getAssignedTo().getDepartment().getDepartmentName() : "General IT Support")
                    .assignedEngineer(java.util.Map.of("engineerId", ticket.getAssignedTo().getId(), "name", ticket.getAssignedTo().getName()))
                    .routingDecision("ALREADY_ASSIGNED")
                    .assignmentStatus("UNCHANGED")
                    .requiresEscalation(false)
                    .reason("Ticket is already assigned to an engineer.")
                    .build();
            ticket.setRoutingResult(existingRouting);
            return;
        }

        com.ticketmanagement.dto.RoutingContextRequest routingRequest = com.ticketmanagement.dto.RoutingContextRequest.builder()
                .ticketId(ticket.getId())
                .title(ticket.getTitle())
                .description(ticket.getDescription())
                .category(ticket.getCategory() != null ? ticket.getCategory().name() : "OTHER")
                .priority(ticket.getPriority() != null ? ticket.getPriority().name() : "MEDIUM")
                .executeAssignment(true)
                .build();

        com.ticketmanagement.dto.RoutingResultDto routingResult = aiAssistanceService.routeTicket(routingRequest);
        ticket.setRoutingResult(routingResult);

        if (routingResult != null) {
            if ("ASSIGNED".equals(routingResult.getAssignmentStatus()) && (routingResult.getAssignedEngineer() != null || routingResult.getSelectedEngineer() != null)) {
                java.util.Map<String, Object> engMap = routingResult.getAssignedEngineer() != null ? routingResult.getAssignedEngineer() : routingResult.getSelectedEngineer();
                Object engIdObj = engMap.get("engineerId");
                String engName = engMap.get("name") != null ? engMap.get("name").toString() : "Support Engineer";
                Long engId = engIdObj != null ? ((Number) engIdObj).longValue() : 2L;

                User engineer = userRepository.findById(engId)
                        .or(() -> userRepository.findAll().stream().filter(u -> u.getRole() == Role.SUPPORT).findFirst())
                        .orElseThrow(() -> new ResourceNotFoundException("No support engineer available in database"));

                ticket.setAssignedTo(engineer);
                ticket.setStatus(Status.ASSIGNED);
                ticketRepository.save(ticket);
                logHistory(ticket, "Auto-routed & Assigned to " + engineer.getName() + " (" + routingResult.getAssignedTeam() + ")", getAuthenticatedUser());
            }

            com.ticketmanagement.dto.RoutingConfirmationDto notification = aiAssistanceService.notifyRouting(routingResult);
            ticket.setRoutingNotification(notification);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public com.ticketmanagement.dto.ResolutionResultDto resolveTicket(Long ticketId) {
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));

        boolean kbFound = ticket.getKnowledgeDocId() != null
                || (ticket.getKnowledgeSimilarity() != null && ticket.getKnowledgeSimilarity() >= 0.80)
                || (ticket.getKnowledgeSolution() != null && !ticket.getKnowledgeSolution().isEmpty());
        boolean kbFailed = Boolean.TRUE.equals(ticket.getForceCreate())
                && (kbFound || ticket.getKnowledgeSolution() != null);
        boolean kbRelevant = kbFound && !kbFailed;

        com.ticketmanagement.dto.ResolutionContext context = com.ticketmanagement.dto.ResolutionContext.builder()
                .ticketId(ticket.getId())
                .issue(ticket.getDescription())
                .category(ticket.getCategory() != null ? formatEnumString(ticket.getCategory().name()) : null)
                .priority(ticket.getPriority() != null ? formatEnumString(ticket.getPriority().name()) : null)
                .knowledgeSolutionFound(kbFound)
                .knowledgeSolutionRelevant(kbRelevant)
                .similarityScore(ticket.getKnowledgeSimilarity())
                .previousResolution(ticket.getKnowledgeSolution())
                .previousResolutionFailed(kbFailed)
                .build();

        return aiAssistanceService.resolveTicket(context);
    }

    private String formatEnumString(String str) {
        if (str == null || str.isEmpty()) return str;
        return str.substring(0, 1).toUpperCase() + str.substring(1).toLowerCase();
    }

    private Priority bumpPriority(Priority priority) {
        if (priority == null)
            return Priority.MEDIUM;
        switch (priority) {
            case LOW:
                return Priority.MEDIUM;
            case MEDIUM:
                return Priority.HIGH;
            case HIGH:
                return Priority.CRITICAL;
            case CRITICAL:
                return Priority.CRITICAL;
            default:
                return Priority.HIGH;
        }
    }

    private LocalDateTime calculateSlaDueAt(LocalDateTime baseTime, Priority priority) {
        if (baseTime == null)
            baseTime = LocalDateTime.now();
        if (priority == null)
            priority = Priority.MEDIUM;
        switch (priority) {
            case CRITICAL:
                return baseTime.plusHours(2);
            case HIGH:
                return baseTime.plusHours(8);
            case MEDIUM:
                return baseTime.plusHours(24);
            case LOW:
                return baseTime.plusHours(72);
            default:
                return baseTime.plusHours(24);
        }
    }

    private Long resolveRootMasterId(Long targetId) {
        if (targetId == null) return null;
        Ticket target = ticketRepository.findById(targetId).orElse(null);
        if (target == null) return targetId;
        if (target.getDuplicateOfTicketId() != null && !target.getDuplicateOfTicketId().equals(targetId)) {
            return resolveRootMasterId(target.getDuplicateOfTicketId());
        }
        return target.getId();
    }

    private TicketDto enrichTicketDto(Ticket ticket) {
        TicketDto dto = dtoMapper.toTicketDto(ticket);
        if (dto == null) return null;

        // Dynamic Affected Count & Linked Tickets for Master Ticket
        java.util.List<Ticket> childTickets = ticketRepository.findByDuplicateOfTicketId(ticket.getId());
        if (!childTickets.isEmpty()) {
            dto.setIsMasterIncident(true);
            dto.setAffectedUsersCount(childTickets.size() + 1);
            dto.setLinkedTickets(childTickets.stream().map(dtoMapper::toTicketDto).toList());
        } else if (Boolean.TRUE.equals(ticket.getIsMasterIncident())) {
            dto.setAffectedUsersCount(1);
        } else {
            dto.setAffectedUsersCount(1);
        }

        // Master Ticket Title for Linked Duplicate
        Long masterId = ticket.getDuplicateOfTicketId() != null ? ticket.getDuplicateOfTicketId() : ticket.getPossibleDuplicateOfTicketId();
        if (masterId != null) {
            ticketRepository.findById(masterId).ifPresent(master -> {
                dto.setMasterTicketTitle(master.getTitle());
            });
        }

        return dto;
    }

    @Override
    public Page<TicketDto> getAllTickets(Pageable pageable) {
        return ticketRepository.findAll(pageable).map(this::enrichTicketDto);
    }

    @Override
    public Page<TicketDto> getMyTickets(Pageable pageable) {
        User currentUser = getAuthenticatedUser();
        return ticketRepository.findByCreatedBy(currentUser, pageable).map(this::enrichTicketDto);
    }

    @Override
    public TicketDto getTicketById(Long id) {
        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));

        User currentUser = getAuthenticatedUser();
        if (currentUser.getRole().name().equals("EMPLOYEE")
                && !ticket.getCreatedBy().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("You can only view your own tickets");
        }

        try {
            com.ticketmanagement.dto.ResolutionResultDto resolutionResult = resolveTicket(id);
            ticket.setResolutionResult(resolutionResult);
        } catch (Exception e) {
            log.warn("[TicketService] Could not resolve ticket #{}: {}", id, e.getMessage());
        }

        return enrichTicketDto(ticket);
    }

    @Override
    @Transactional
    public TicketDto linkToMasterTicket(Long id, Long masterTicketId) {
        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));

        Long rootMasterId = resolveRootMasterId(masterTicketId);
        Ticket masterTicket = ticketRepository.findById(rootMasterId)
                .orElseThrow(() -> new ResourceNotFoundException("Master Ticket not found"));

        User currentUser = getAuthenticatedUser();

        // Mark target as Master Incident
        masterTicket.setIsMasterIncident(true);

        // Mark ticket as confirmed duplicate of master
        ticket.setIsDuplicate(true);
        ticket.setDuplicateOfTicketId(rootMasterId);
        ticket.setPossibleDuplicateOfTicketId(null);
        ticket.setNeedsHumanReview(false);
        ticket.setIsMasterIncident(false);

        ticket = ticketRepository.save(ticket);

        long duplicateCount = ticketRepository.countByDuplicateOfTicketId(rootMasterId);
        masterTicket.setAffectedUsersCount((int) duplicateCount + 1);
        ticketRepository.save(masterTicket);

        logHistory(ticket, "Linked as duplicate to Master Ticket #" + rootMasterId, currentUser);
        logHistory(masterTicket, "Ticket #" + ticket.getId() + " linked as duplicate.", currentUser);

        return enrichTicketDto(ticket);
    }

    @Override
    @Transactional
    public TicketDto assignTicket(Long id, Long assignedToId) {
        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));
        User assignedTo = userRepository.findById(assignedToId)
                .orElseThrow(() -> new ResourceNotFoundException("Support engineer not found"));

        ticket.setAssignedTo(assignedTo);
        ticket.setStatus(Status.ASSIGNED);

        ticket = ticketRepository.save(ticket);
        logHistory(ticket, "Assigned to " + assignedTo.getName(), getAuthenticatedUser());

        return dtoMapper.toTicketDto(ticket);
    }

    @Override
    @Transactional
    public TicketDto updateTicketStatus(Long id, Status status) {
        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));

        ticket.setStatus(status);
        ticket = ticketRepository.save(ticket);
        logHistory(ticket, "Status updated to " + status.name(), getAuthenticatedUser());

        if (status == Status.RESOLVED) {
            resolveLinkedDuplicates(ticket,
                    ticket.getResolutionNotes() != null ? ticket.getResolutionNotes() : "Resolved",
                    getAuthenticatedUser());
        }

        return dtoMapper.toTicketDto(ticket);
    }

    @Override
    @Transactional
    public TicketDto addResolutionNotes(Long id, String notes) {
        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));

        String cleanNotes = notes != null ? notes.replaceAll("^\"|\"$", "").trim() : "";
        if (cleanNotes.startsWith("{") && cleanNotes.contains("\"notes\"")) {
            try {
                com.fasterxml.jackson.databind.JsonNode node = new com.fasterxml.jackson.databind.ObjectMapper().readTree(cleanNotes);
                if (node.has("notes")) {
                    cleanNotes = node.get("notes").asText();
                }
            } catch (Exception e) {
                log.warn("Could not parse JSON notes string: {}", e.getMessage());
            }
        }

        ticket.setResolutionNotes(cleanNotes);
        ticket.setStatus(Status.RESOLVED);
        ticket = ticketRepository.save(ticket);
        logHistory(ticket, "Resolution notes added and marked as RESOLVED", getAuthenticatedUser());

        // Index in Knowledge Base / ChromaDB for future AI retrieval
        try {
            aiAssistanceService.indexTicket(ticket);
        } catch (Exception e) {
            log.warn("Failed to index resolved ticket #{} in Knowledge Base: {}", id, e.getMessage());
        }

        resolveLinkedDuplicates(ticket, cleanNotes, getAuthenticatedUser());

        return enrichTicketDto(ticket);
    }

    private void resolveLinkedDuplicates(Ticket masterTicket, String notes, User actor) {
        java.util.List<Ticket> duplicates = ticketRepository.findByDuplicateOfTicketId(masterTicket.getId());
        for (Ticket dup : duplicates) {
            if (dup.getStatus() != Status.RESOLVED && dup.getStatus() != Status.CLOSED) {
                dup.setStatus(Status.RESOLVED);
                dup.setResolutionNotes("Resolved via Master Incident #" + masterTicket.getId() + ": " + notes);
                ticketRepository.save(dup);
                logHistory(dup, "Notification: Resolved via Master Incident #" + masterTicket.getId() + ". Resolution: "
                        + notes, actor);
                System.out.println("[NOTIFICATION SENT] Employee (" + dup.getCreatedBy().getEmail()
                        + ") notified of resolution for ticket #" + dup.getId() + " via Master Ticket #"
                        + masterTicket.getId());
            }
        }
    }

    @Override
    @Transactional
    public void deleteTicket(Long id) {
        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));

        User currentUser = getAuthenticatedUser();
        // Allow deletion if the user is the creator OR if the user is SUPPORT/ADMIN
        if (currentUser.getRole().name().equals("EMPLOYEE")
                && !ticket.getCreatedBy().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("You can only delete your own tickets");
        }

        // Delete associated history first to avoid foreign key constraints
        ticketHistoryRepository.deleteByTicket(ticket);
        ticketRepository.delete(ticket);
    }

    @Override
    @Transactional
    public TicketDto resolveDuplicateReview(Long id, Boolean confirmed) {
        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));

        User currentUser = getAuthenticatedUser();

        if (Boolean.TRUE.equals(confirmed)) {
            // Path A: Confirmed as a duplicate of possibleDuplicateOfTicketId
            Long rawMasterId = ticket.getPossibleDuplicateOfTicketId();
            if (rawMasterId == null) {
                rawMasterId = ticket.getDuplicateOfTicketId();
            }

            Long targetMasterId = resolveRootMasterId(rawMasterId);
            if (targetMasterId == null) {
                targetMasterId = rawMasterId;
            }

            ticket.setIsDuplicate(true);
            ticket.setDuplicateOfTicketId(targetMasterId);
            ticket.setPossibleDuplicateOfTicketId(null);
            ticket.setNeedsHumanReview(false);
            ticket.setIsMasterIncident(false);

            ticket = ticketRepository.save(ticket);
            logHistory(ticket, "Duplicate Review Resolved: Confirmed as duplicate of Ticket #" + targetMasterId,
                    currentUser);

            if (targetMasterId != null) {
                final Long finalMasterId = targetMasterId;
                ticketRepository.findById(finalMasterId).ifPresent(targetMaster -> {
                    targetMaster.setIsMasterIncident(true);
                    long dupCount = ticketRepository.countByDuplicateOfTicketId(finalMasterId);
                    targetMaster.setAffectedUsersCount((int) dupCount + 1);

                    boolean isEligible = !Boolean.TRUE.equals(targetMaster.getNeedsHumanReview())
                            && targetMaster.getPossibleDuplicateOfTicketId() == null
                            && !Boolean.TRUE.equals(targetMaster.getIsDuplicate());

                    if (dupCount >= 3 && isEligible) {
                        Priority oldPriority = targetMaster.getPriority();
                        Priority newPriority = bumpPriority(oldPriority);
                        targetMaster.setPriority(newPriority);

                        LocalDateTime baseTime = targetMaster.getCreatedAt() != null ? targetMaster.getCreatedAt()
                                : LocalDateTime.now();
                        targetMaster.setSlaDueAt(calculateSlaDueAt(baseTime, newPriority));

                        logHistory(targetMaster, "Escalated to Master Incident (" + dupCount
                                + " duplicates reported). Priority bumped from " + oldPriority + " to " + newPriority,
                                currentUser);
                    }
                    ticketRepository.save(targetMaster);
                });
            }
        } else {
            // Path B: Rejected (not a duplicate, independent ticket)
            ticket.setIsDuplicate(false);
            ticket.setPossibleDuplicateOfTicketId(null);
            ticket.setNeedsHumanReview(false);

            ticket = ticketRepository.save(ticket);
            logHistory(ticket, "Duplicate Review Resolved: Rejected duplicate flag. Confirmed as independent incident.",
                    currentUser);

            // Re-evaluate master escalation eligibility on ticket itself now that it is
            // clean
            long dupCount = ticketRepository.countByDuplicateOfTicketId(ticket.getId());
            boolean isEligible = !Boolean.TRUE.equals(ticket.getNeedsHumanReview())
                    && ticket.getPossibleDuplicateOfTicketId() == null
                    && !Boolean.TRUE.equals(ticket.getIsDuplicate());

            if (dupCount >= 3 && !Boolean.TRUE.equals(ticket.getIsMasterIncident()) && isEligible) {
                ticket.setIsMasterIncident(true);
                Priority oldPriority = ticket.getPriority();
                Priority newPriority = bumpPriority(oldPriority);
                ticket.setPriority(newPriority);

                LocalDateTime baseTime = ticket.getCreatedAt() != null ? ticket.getCreatedAt() : LocalDateTime.now();
                ticket.setSlaDueAt(calculateSlaDueAt(baseTime, newPriority));

                logHistory(
                        ticket, "Escalated to Master Incident (" + dupCount
                                + " duplicates reported). Priority bumped from " + oldPriority + " to " + newPriority,
                        currentUser);
                ticket = ticketRepository.save(ticket);
            }
        }

        return dtoMapper.toTicketDto(ticket);
    }

    @org.springframework.context.event.EventListener(org.springframework.boot.context.event.ApplicationReadyEvent.class)
    public void auditContradictoryMasterTickets() {
        java.util.List<Ticket> allTickets = ticketRepository.findAll();
        for (Ticket t : allTickets) {
            if (Boolean.TRUE.equals(t.getIsMasterIncident()) && (Boolean.TRUE.equals(t.getNeedsHumanReview())
                    || t.getPossibleDuplicateOfTicketId() != null || Boolean.TRUE.equals(t.getIsDuplicate()))) {
                log.warn(
                        "[DATA AUDIT WARNING] Contradictory ticket state detected for Ticket #{}: isMasterIncident=true but needsHumanReview={}/possibleDup={}/isDup={}. Revoking Master status pending human review resolution.",
                        t.getId(), t.getNeedsHumanReview(), t.getPossibleDuplicateOfTicketId(), t.getIsDuplicate());
                t.setIsMasterIncident(false);
                ticketRepository.save(t);
            }
        }
    }

    private void logHistory(Ticket ticket, String action, User user) {
        TicketHistory history = TicketHistory.builder()
                .ticket(ticket)
                .action(action)
                .performedBy(user)
                .build();
        ticketHistoryRepository.save(history);
    }
}
