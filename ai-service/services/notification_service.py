from typing import Dict, Any, Optional


class NotificationService:
    """
    Notification & Routing Confirmation Service (Routing Agent Step 6).
    Generates structured, notification-ready payloads and routing confirmations
    without performing external API calls or database mutations.
    """

    def create_assignment_notification(self, routing_result: Dict[str, Any]) -> Dict[str, Any]:
        """
        Processes a routing result and generates a structured notification payload.
        """
        if not routing_result or not isinstance(routing_result, dict):
            return {
                "ticketId": None,
                "notificationType": "TICKET_ASSIGNMENT",
                "notificationStatus": "NOT_SENT",
                "reason": "Invalid or missing routing result dictionary."
            }

        ticket_id = routing_result.get("ticketId")
        if ticket_id is None:
            ticket_id = routing_result.get("ticket_id")

        if ticket_id is None:
            return {
                "ticketId": None,
                "notificationType": "TICKET_ASSIGNMENT",
                "notificationStatus": "NOT_SENT",
                "reason": "Missing ticket ID in routing result."
            }

        requires_escalation = routing_result.get("requiresEscalation", False)
        routing_decision = routing_result.get("routingDecision", "")
        assignment_status = routing_result.get("assignmentStatus", "")
        assigned_team = routing_result.get("assignedTeam", "General IT Support")

        # 1. Escalation / Critical Ticket Handling
        if requires_escalation or routing_decision == "PRIORITY_ESCALATION_REQUIRED":
            return {
                "ticketId": ticket_id,
                "notificationType": "ESCALATION_REQUIRED",
                "notificationStatus": "NOTIFICATION_READY",
                "reason": "Ticket requires escalation and was not assigned automatically."
            }

        # 2. Already Assigned Ticket Handling (Suppress duplicate notification)
        if routing_decision == "ALREADY_ASSIGNED":
            return {
                "ticketId": ticket_id,
                "notificationType": "TICKET_ASSIGNMENT",
                "notificationStatus": "NOT_SENT",
                "reason": "Ticket is already assigned. Duplicate notification suppressed."
            }

        # 3. Unassigned / Failed Assignment Handling
        if assignment_status != "ASSIGNED" or routing_decision != "TICKET_ASSIGNED":
            return {
                "ticketId": ticket_id,
                "notificationType": "TICKET_ASSIGNMENT",
                "notificationStatus": "NOT_SENT",
                "reason": "No successful ticket assignment exists."
            }

        assigned_engineer = routing_result.get("assignedEngineer")
        if assigned_engineer is None:
            assigned_engineer = routing_result.get("selectedEngineer")

        if not assigned_engineer or not isinstance(assigned_engineer, dict):
            return {
                "ticketId": ticket_id,
                "notificationType": "TICKET_ASSIGNMENT",
                "notificationStatus": "NOT_SENT",
                "reason": "No engineer was assigned to the ticket."
            }

        engineer_id = assigned_engineer.get("engineerId")
        if engineer_id is None:
            engineer_id = assigned_engineer.get("id")

        if engineer_id is None:
            return {
                "ticketId": ticket_id,
                "notificationType": "TICKET_ASSIGNMENT",
                "notificationStatus": "NOT_SENT",
                "reason": "Missing recipient engineer ID."
            }

        engineer_name = assigned_engineer.get("name") or assigned_engineer.get("engineerName")
        if not engineer_name:
            engineer_name = f"Engineer #{engineer_id}"

        # 4. Successful Ticket Assignment Notification
        return {
            "ticketId": ticket_id,
            "notificationType": "TICKET_ASSIGNED",
            "recipientId": engineer_id,
            "recipientName": engineer_name,
            "assignedTeam": assigned_team,
            "message": f"Ticket #{ticket_id} has been assigned to you.",
            "notificationStatus": "NOTIFICATION_READY"
        }

    def confirm_routing_and_notify(self, routing_result: Dict[str, Any]) -> Dict[str, Any]:
        """
        Combines Step 5 routing confirmation and Step 6 notification payload into a single object.
        """
        notification = self.create_assignment_notification(routing_result)
        ticket_id = routing_result.get("ticketId") if routing_result.get("ticketId") is not None else routing_result.get("ticket_id")

        assigned_engineer = routing_result.get("assignedEngineer")
        if assigned_engineer is None:
            assigned_engineer = routing_result.get("selectedEngineer")

        confirmation = {
            "assignedTeam": routing_result.get("assignedTeam", "General IT Support"),
            "assignedEngineer": assigned_engineer,
            "assignmentStatus": routing_result.get("assignmentStatus", "NOT_ASSIGNED"),
            "routingDecision": routing_result.get("routingDecision", "UNKNOWN")
        }

        return {
            "ticketId": ticket_id,
            "routingConfirmation": confirmation,
            "notification": notification
        }
