package com.ticketmanagement.dto;

import com.ticketmanagement.entity.Category;
import com.ticketmanagement.entity.Priority;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import lombok.Builder;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class TicketCreateRequest {
    @NotBlank(message = "Title is required")
    private String title;

    @NotBlank(message = "Description is required")
    private String description;

    private Category category;

    private Priority priority;

    private String attachmentUrl;

    /** When true, forces ticket creation even if a knowledge match exists. */
    private Boolean forceCreate;
}
