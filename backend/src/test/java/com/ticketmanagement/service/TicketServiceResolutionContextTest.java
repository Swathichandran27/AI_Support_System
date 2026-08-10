package com.ticketmanagement.service;

import com.ticketmanagement.dto.ResolutionContext;
import com.ticketmanagement.dto.TicketCreateRequest;
import com.ticketmanagement.dto.TicketDto;
import com.ticketmanagement.entity.Category;
import com.ticketmanagement.entity.Priority;
import com.ticketmanagement.entity.Role;
import com.ticketmanagement.entity.Ticket;
import com.ticketmanagement.entity.User;
import com.ticketmanagement.mapper.DtoMapper;
import com.ticketmanagement.repository.TicketHistoryRepository;
import com.ticketmanagement.repository.TicketRepository;
import com.ticketmanagement.repository.UserRepository;
import com.ticketmanagement.service.impl.TicketServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TicketServiceResolutionContextTest {

    @Mock
    private TicketRepository ticketRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private TicketHistoryRepository ticketHistoryRepository;

    @Mock
    private DtoMapper dtoMapper;

    @Mock
    private AIAssistanceService aiAssistanceService;

    @Mock
    private SecurityContext securityContext;

    @Mock
    private Authentication authentication;

    @InjectMocks
    private TicketServiceImpl ticketService;

    private User testUser;

    @BeforeEach
    void setUp() {
        testUser = User.builder()
                .id(1L)
                .email("test@example.com")
                .name("Test User")
                .role(Role.EMPLOYEE)
                .build();

        lenient().when(securityContext.getAuthentication()).thenReturn(authentication);
        lenient().when(authentication.getName()).thenReturn("test@example.com");
        SecurityContextHolder.setContext(securityContext);
        lenient().when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
    }

    @Test
    @DisplayName("TEST 1 — No KB solution: Ticket created, Analysis Agent runs, ResolutionContext created")
    void testScenario1_NoKbSolution() {
        TicketCreateRequest request = TicketCreateRequest.builder()
                .title("Teams Freezes")
                .description("My Teams freezes whenever I share my screen.")
                .category(Category.SOFTWARE)
                .priority(Priority.MEDIUM)
                .forceCreate(false)
                .build();

        doAnswer(invocation -> {
            Ticket t = invocation.getArgument(0);
            t.setCreateTicketNeeded(true);
            t.setCategory(Category.SOFTWARE);
            t.setPriority(Priority.MEDIUM);
            t.setKnowledgeSimilarity(0.43);
            return null;
        }).when(aiAssistanceService).predictCategoryAndPriority(any(Ticket.class));

        when(ticketRepository.save(any(Ticket.class))).thenAnswer(invocation -> {
            Ticket t = invocation.getArgument(0);
            if (t.getId() == null) t.setId(1042L);
            return t;
        });

        when(dtoMapper.toTicketDto(any(Ticket.class))).thenAnswer(invocation -> {
            Ticket t = invocation.getArgument(0);
            return TicketDto.builder()
                    .id(t.getId())
                    .title(t.getTitle())
                    .description(t.getDescription())
                    .category(t.getCategory())
                    .priority(t.getPriority())
                    .resolutionContext(t.getResolutionContext())
                    .build();
        });

        when(aiAssistanceService.resolveTicket(any())).thenAnswer(invocation -> {
            com.ticketmanagement.dto.ResolutionContext ctx = invocation.getArgument(0);
            return com.ticketmanagement.dto.ResolutionResultDto.builder()
                    .ticketId(ctx.getTicketId())
                    .decision("AUTOMATE")
                    .riskLevel("LOW")
                    .automationAllowed(true)
                    .status("RESOLUTION_READY")
                    .build();
        });

        TicketDto result = ticketService.createTicket(request);

        assertNotNull(result);
        assertEquals(1042L, result.getId());
        verify(ticketRepository).save(any(Ticket.class));
        verify(aiAssistanceService).indexTicket(any(Ticket.class));

        ResolutionContext context = result.getResolutionContext();
        assertNotNull(context, "ResolutionContext must be created when ticket is persisted");
        assertEquals(1042L, context.getTicketId());
        assertEquals("My Teams freezes whenever I share my screen.", context.getIssue());
        assertEquals("Software", context.getCategory());
        assertEquals("Medium", context.getPriority());
        assertFalse(context.isKnowledgeSolutionFound());
        assertFalse(context.isKnowledgeSolutionRelevant());
        assertEquals(0.43, context.getSimilarityScore());
        assertNull(context.getPreviousResolution());
        assertFalse(context.isPreviousResolutionFailed());
    }

    @Test
    @DisplayName("TEST 2 — KB solution found & employee confirms: Ticket suppressed, ResolutionContext NOT created")
    void testScenario2_KbSolutionFoundAndConfirmed() {
        TicketCreateRequest request = TicketCreateRequest.builder()
                .title("VPN Connection Failed")
                .description("Cannot connect to Cisco VPN")
                .forceCreate(false)
                .build();

        doAnswer(invocation -> {
            Ticket t = invocation.getArgument(0);
            t.setCreateTicketNeeded(false);
            t.setKnowledgeDocId(55L);
            t.setKnowledgeSimilarity(0.89);
            t.setKnowledgeSolution("Restart Cisco VPN service and re-enter credentials.");
            return null;
        }).when(aiAssistanceService).predictCategoryAndPriority(any(Ticket.class));

        TicketDto result = ticketService.createTicket(request);

        assertNotNull(result);
        assertTrue(result.getKnowledgeMatchFound());
        assertEquals("Restart Cisco VPN service and re-enter credentials.", result.getKnowledgeSolution());
        assertEquals(0.89, result.getKnowledgeSimilarity());
        assertEquals(55L, result.getKnowledgeDocId());

        // Verify ticket was NOT saved and ResolutionContext was NOT created
        verify(ticketRepository, never()).save(any(Ticket.class));
        verify(aiAssistanceService, never()).indexTicket(any(Ticket.class));
        assertNull(result.getResolutionContext(), "ResolutionContext must NOT be created when KB match suppresses ticket");
    }

    @Test
    @DisplayName("TEST 3 — KB solution found but employee says not resolved (forceCreate=true): Ticket created, ResolutionContext created with previousResolutionFailed=true")
    void testScenario3_KbSolutionFoundButRejectedByEmployee() {
        TicketCreateRequest request = TicketCreateRequest.builder()
                .title("VPN Connection Failed")
                .description("Cannot connect to Cisco VPN")
                .forceCreate(true)
                .build();

        doAnswer(invocation -> {
            Ticket t = invocation.getArgument(0);
            t.setCreateTicketNeeded(true);
            t.setCategory(Category.VPN);
            t.setPriority(Priority.HIGH);
            t.setKnowledgeDocId(55L);
            t.setKnowledgeSimilarity(0.89);
            t.setKnowledgeSolution("Restart Cisco VPN service and re-enter credentials.");
            return null;
        }).when(aiAssistanceService).predictCategoryAndPriority(any(Ticket.class));

        when(ticketRepository.save(any(Ticket.class))).thenAnswer(invocation -> {
            Ticket t = invocation.getArgument(0);
            if (t.getId() == null) t.setId(1043L);
            return t;
        });

        when(dtoMapper.toTicketDto(any(Ticket.class))).thenAnswer(invocation -> {
            Ticket t = invocation.getArgument(0);
            return TicketDto.builder()
                    .id(t.getId())
                    .title(t.getTitle())
                    .description(t.getDescription())
                    .category(t.getCategory())
                    .priority(t.getPriority())
                    .resolutionContext(t.getResolutionContext())
                    .build();
        });

        when(aiAssistanceService.resolveTicket(any())).thenAnswer(invocation -> {
            com.ticketmanagement.dto.ResolutionContext ctx = invocation.getArgument(0);
            return com.ticketmanagement.dto.ResolutionResultDto.builder()
                    .ticketId(ctx.getTicketId())
                    .decision("AUTOMATE")
                    .riskLevel("LOW")
                    .automationAllowed(true)
                    .status("RESOLUTION_READY")
                    .build();
        });

        TicketDto result = ticketService.createTicket(request);

        assertNotNull(result);
        assertEquals(1043L, result.getId());
        verify(ticketRepository).save(any(Ticket.class));

        ResolutionContext context = result.getResolutionContext();
        assertNotNull(context);
        assertEquals(1043L, context.getTicketId());
        assertEquals("Vpn", context.getCategory());
        assertEquals("High", context.getPriority());
        assertTrue(context.isKnowledgeSolutionFound());
        assertFalse(context.isKnowledgeSolutionRelevant());
        assertEquals(0.89, context.getSimilarityScore());
        assertEquals("Restart Cisco VPN service and re-enter credentials.", context.getPreviousResolution());
        assertTrue(context.isPreviousResolutionFailed(), "previousResolutionFailed must be true when user forces creation after KB match");
    }
}
