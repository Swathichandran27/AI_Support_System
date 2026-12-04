package com.ticketmanagement.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TicketCommentRequest {

    @NotBlank(message = "Comment message cannot be empty")
    private String message;

    // Optional alias field to handle both { "message": "..." } and { "text": "..." }
    private String text;

    public String getEffectiveMessage() {
        if (message != null && !message.trim().isEmpty()) {
            return message.trim();
        }
        if (text != null && !text.trim().isEmpty()) {
            return text.trim();
        }
        return "";
    }
}
