package com.ticketmanagement.mapper;

import com.ticketmanagement.dto.TicketDto;
import com.ticketmanagement.dto.UserDto;
import com.ticketmanagement.entity.Ticket;
import com.ticketmanagement.entity.User;
import org.springframework.stereotype.Component;

@Component
public class DtoMapper {

    public UserDto toUserDto(User user) {
        if (user == null) {
            return null;
        }
        return UserDto.builder()
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .role(user.getRole())
                .departmentName(user.getDepartment() != null ? user.getDepartment().getDepartmentName() : null)
                .createdAt(user.getCreatedAt())
                .build();
    }

    public TicketDto toTicketDto(Ticket ticket) {
        if (ticket == null) {
            return null;
        }
        return TicketDto.builder()
                .id(ticket.getId())
                .title(ticket.getTitle())
                .description(ticket.getDescription())
                .category(ticket.getCategory())
                .subcategory(ticket.getSubcategory())
                .priority(ticket.getPriority())
                .status(ticket.getStatus())
                .isDuplicate(ticket.getIsDuplicate())
                .duplicateOfTicketId(ticket.getDuplicateOfTicketId())
                .possibleDuplicateOfTicketId(ticket.getPossibleDuplicateOfTicketId())
                .duplicateReasoning(ticket.getDuplicateReasoning())
                .needsHumanReview(ticket.getNeedsHumanReview())
                .isMasterIncident(ticket.getIsMasterIncident())
                .affectedUsersCount(ticket.getAffectedUsersCount())
                .slaDueAt(ticket.getSlaDueAt())
                .classificationConfidence(ticket.getClassificationConfidence())
                .createdBy(toUserDto(ticket.getCreatedBy()))
                .assignedTo(toUserDto(ticket.getAssignedTo()))
                .resolutionNotes(ticket.getResolutionNotes())
                .attachmentUrl(ticket.getAttachmentUrl())
                .createdAt(ticket.getCreatedAt())
                .updatedAt(ticket.getUpdatedAt())
                .knowledgeMatchFound(Boolean.FALSE.equals(ticket.getCreateTicketNeeded()) ? true : null)
                .knowledgeSolution(ticket.getKnowledgeSolution())
                .knowledgeSimilarity(ticket.getKnowledgeSimilarity())
                .knowledgeDocId(ticket.getKnowledgeDocId())
                .resolutionContext(ticket.getResolutionContext())
                .resolutionResult(ticket.getResolutionResult())
                .routingResult(ticket.getRoutingResult())
                .routingNotification(ticket.getRoutingNotification())
                .build();
    }
}
