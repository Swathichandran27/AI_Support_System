package com.ticketmanagement.dto;

import com.ticketmanagement.entity.Category;
import com.ticketmanagement.entity.Priority;
import com.ticketmanagement.entity.Status;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class TicketDto {
    private Long id;
    private String title;
    private String description;
    private Category category;
    private String subcategory;
    private Priority priority;
    private Status status;
    private Boolean isDuplicate;
    private Long duplicateOfTicketId;
    private Long possibleDuplicateOfTicketId;
    private String duplicateReasoning;
    private Boolean needsHumanReview;
    private Boolean isMasterIncident;
    private Integer affectedUsersCount;
    private LocalDateTime slaDueAt;
    private Double classificationConfidence;
    private UserDto createdBy;
    private UserDto assignedTo;
    private String resolutionNotes;
    private String attachmentUrl;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
