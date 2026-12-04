import os
import sys
import unittest

# Ensure ai-service module can be imported
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
VALIDATION_DIR = os.path.dirname(SCRIPT_DIR)  # validation/
PROJECT_ROOT = os.path.dirname(VALIDATION_DIR)  # AI_Support_System/
AI_SERVICE_DIR = os.path.join(PROJECT_ROOT, "ai-service")

if AI_SERVICE_DIR not in sys.path:
    sys.path.insert(0, AI_SERVICE_DIR)

from services.notification_service import NotificationService
from services.routing_service import RoutingService


class TestRoutingStep6(unittest.TestCase):

    def setUp(self):
        self.notification_service = NotificationService()
        self.routing_service = RoutingService()

    def test_01_successfully_assigned_ticket_notification(self):
        # Step 5 assigned result
        routing_result = {
            "ticketId": 1041,
            "assignedTeam": "Software Support",
            "assignedEngineer": {
                "engineerId": 102,
                "name": "Engineer B"
            },
            "routingDecision": "TICKET_ASSIGNED",
            "assignmentStatus": "ASSIGNED",
            "requiresEscalation": False
        }
        res = self.notification_service.confirm_routing_and_notify(routing_result)

        print("[RoutingAgent Step 6 - Test 1 Successfully Assigned]")
        print(f"Response: {res}")
        print("-" * 50)

        self.assertEqual(res.get("ticketId"), 1041)

        conf = res.get("routingConfirmation", {})
        self.assertEqual(conf.get("assignmentStatus"), "ASSIGNED")
        self.assertEqual(conf.get("routingDecision"), "TICKET_ASSIGNED")

        notif = res.get("notification", {})
        self.assertEqual(notif.get("notificationType"), "TICKET_ASSIGNED")
        self.assertEqual(notif.get("recipientId"), 102)
        self.assertEqual(notif.get("recipientName"), "Engineer B")
        self.assertEqual(notif.get("notificationStatus"), "NOTIFICATION_READY")
        self.assertIn("Ticket #1041 has been assigned to you", notif.get("message", ""))

    def test_02_unassigned_ticket_notification_not_sent(self):
        # Unassigned ticket -> notificationStatus NOT_SENT
        routing_result = {
            "ticketId": 1042,
            "assignedTeam": "Software Support",
            "routingDecision": "NO_ENGINEER_AVAILABLE",
            "assignmentStatus": "NOT_ASSIGNED",
            "requiresEscalation": False
        }
        res = self.notification_service.confirm_routing_and_notify(routing_result)

        notif = res.get("notification", {})
        self.assertEqual(notif.get("notificationStatus"), "NOT_SENT")
        self.assertIn("No successful ticket assignment exists", notif.get("reason", ""))

    def test_03_missing_assigned_engineer_safe_failure(self):
        # Missing assignedEngineer object -> NOT_SENT
        routing_result = {
            "ticketId": 1043,
            "assignedTeam": "Software Support",
            "assignedEngineer": None,
            "routingDecision": "TICKET_ASSIGNED",
            "assignmentStatus": "ASSIGNED",
            "requiresEscalation": False
        }
        res = self.notification_service.create_assignment_notification(routing_result)

        self.assertEqual(res.get("notificationStatus"), "NOT_SENT")
        self.assertIn("No engineer was assigned", res.get("reason", ""))

    def test_04_critical_escalation_notification(self):
        # CRITICAL ticket -> ESCALATION_REQUIRED notification
        routing_result = {
            "ticketId": 1044,
            "assignedTeam": "Software Support",
            "routingDecision": "PRIORITY_ESCALATION_REQUIRED",
            "assignmentStatus": "NOT_ASSIGNED",
            "requiresEscalation": True
        }
        res = self.notification_service.create_assignment_notification(routing_result)

        self.assertEqual(res.get("notificationType"), "ESCALATION_REQUIRED")
        self.assertEqual(res.get("notificationStatus"), "NOTIFICATION_READY")
        self.assertIn("escalation", res.get("reason", "").lower())

    def test_05_already_assigned_ticket_duplicate_suppression(self):
        # ALREADY_ASSIGNED decision -> NOT_SENT (suppress duplicate)
        routing_result = {
            "ticketId": 1042,
            "assignedTeam": "Software Support",
            "routingDecision": "ALREADY_ASSIGNED",
            "assignmentStatus": "UNCHANGED",
            "requiresEscalation": False
        }
        res = self.notification_service.create_assignment_notification(routing_result)

        self.assertEqual(res.get("notificationStatus"), "NOT_SENT")
        self.assertIn("already assigned", res.get("reason", "").lower())

    def test_06_missing_ticket_id_safe_failure(self):
        # Missing ticketId -> NOT_SENT
        routing_result = {
            "assignedTeam": "Software Support",
            "assignedEngineer": {"engineerId": 102, "name": "Engineer B"},
            "routingDecision": "TICKET_ASSIGNED",
            "assignmentStatus": "ASSIGNED"
        }
        res = self.notification_service.create_assignment_notification(routing_result)

        self.assertEqual(res.get("notificationStatus"), "NOT_SENT")
        self.assertIn("Missing ticket ID", res.get("reason", ""))

    def test_07_missing_engineer_id_safe_failure(self):
        # Missing engineerId in assignedEngineer -> NOT_SENT
        routing_result = {
            "ticketId": 1045,
            "assignedTeam": "Software Support",
            "assignedEngineer": {"name": "Engineer B"},
            "routingDecision": "TICKET_ASSIGNED",
            "assignmentStatus": "ASSIGNED"
        }
        res = self.notification_service.create_assignment_notification(routing_result)

        self.assertEqual(res.get("notificationStatus"), "NOT_SENT")
        self.assertIn("Missing recipient engineer ID", res.get("reason", ""))

    def test_08_missing_engineer_name_fallback_formatting(self):
        # Missing name -> fallback to "Engineer #102"
        routing_result = {
            "ticketId": 1046,
            "assignedTeam": "Software Support",
            "assignedEngineer": {"engineerId": 102},
            "routingDecision": "TICKET_ASSIGNED",
            "assignmentStatus": "ASSIGNED"
        }
        res = self.notification_service.create_assignment_notification(routing_result)

        self.assertEqual(res.get("notificationStatus"), "NOTIFICATION_READY")
        self.assertEqual(res.get("recipientName"), "Engineer #102")

    def test_09_verify_notification_message_format(self):
        # Message content must contain ticket ID and assignment text
        routing_result = {
            "ticketId": 1047,
            "assignedTeam": "Software Support",
            "assignedEngineer": {"engineerId": 102, "name": "Engineer B"},
            "routingDecision": "TICKET_ASSIGNED",
            "assignmentStatus": "ASSIGNED"
        }
        res = self.notification_service.create_assignment_notification(routing_result)

        self.assertEqual(res.get("message"), "Ticket #1047 has been assigned to you.")

    def test_10_step_1_to_5_pipeline_integration(self):
        # Full Step 1-6 pipeline integration simulation
        sample_engineers = [
            {"id": 101, "name": "Engineer A", "role": "SUPPORT", "team": "Software Support", "activeTicketCount": 8},
            {"id": 102, "name": "Engineer B", "role": "SUPPORT", "team": "Software Support", "activeTicketCount": 3},
        ]
        mock_db = {
            "users": {102: {"id": 102, "name": "Engineer B", "role": "SUPPORT", "team": "Software Support"}},
            "tickets": {1041: {"id": 1041, "category": "SOFTWARE", "priority": "HIGH", "assignedToId": None, "status": "OPEN"}}
        }

        context = {
            "ticketId": 1041,
            "category": "SOFTWARE",
            "priority": "HIGH",
            "engineers": sample_engineers,
            "executeAssignment": True,
            "mock_db": mock_db
        }

        routing_res = self.routing_service.route_ticket(context)
        final_confirmation = self.notification_service.confirm_routing_and_notify(routing_res)

        self.assertEqual(final_confirmation.get("ticketId"), 1041)
        self.assertEqual(final_confirmation["routingConfirmation"]["routingDecision"], "TICKET_ASSIGNED")
        self.assertEqual(final_confirmation["notification"]["notificationStatus"], "NOTIFICATION_READY")
        self.assertEqual(final_confirmation["notification"]["recipientId"], 102)


if __name__ == "__main__":
    unittest.main()
