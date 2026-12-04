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

from services.routing_service import RoutingService


class TestRoutingStep5(unittest.TestCase):

    def setUp(self):
        self.routing_service = RoutingService()

        # Isolated test database in-memory structure
        self.mock_users = {
            101: {"id": 101, "name": "Engineer A", "role": "SUPPORT", "team": "Software Support"},
            102: {"id": 102, "name": "Engineer B", "role": "SUPPORT", "team": "Software Support"},
            103: {"id": 103, "name": "Engineer C", "role": "SUPPORT", "team": "Network Support"},
            108: {"id": 108, "name": "Employee User", "role": "EMPLOYEE", "team": "Software Support"},
        }

        self.mock_tickets = {
            1041: {"id": 1041, "category": "SOFTWARE", "priority": "HIGH", "assignedToId": None, "status": "OPEN"},
            1042: {"id": 1042, "category": "SOFTWARE", "priority": "MEDIUM", "assignedToId": 101, "status": "ASSIGNED"}, # already assigned
            1044: {"id": 1044, "category": "SOFTWARE", "priority": "CRITICAL", "assignedToId": None, "status": "OPEN"},
        }

        self.sample_engineers = [
            {"id": 101, "name": "Engineer A", "role": "SUPPORT", "team": "Software Support", "activeTicketCount": 8},
            {"id": 102, "name": "Engineer B", "role": "SUPPORT", "team": "Software Support", "activeTicketCount": 3},
            {"id": 103, "name": "Engineer C", "role": "SUPPORT", "team": "Network Support", "activeTicketCount": 2},
        ]

    def _get_mock_db(self):
        return {
            "users": self.mock_users,
            "tickets": self.mock_tickets
        }

    def test_01_valid_engineer_assignment_execution(self):
        # Ticket 1041 is unassigned -> assign to lowest workload Engineer B (102)
        context = {
            "ticketId": 1041,
            "category": "SOFTWARE",
            "priority": "HIGH",
            "engineers": self.sample_engineers,
            "executeAssignment": True,
            "mock_db": self._get_mock_db()
        }
        result = self.routing_service.route_ticket(context)

        print("[RoutingAgent Step 5 - Test 1 Valid Assignment]")
        print(f"Result: {result}")
        print("-" * 50)

        self.assertEqual(result.get("routingDecision"), "TICKET_ASSIGNED")
        self.assertEqual(result.get("assignmentStatus"), "ASSIGNED")
        self.assertFalse(result.get("requiresEscalation"))
        self.assertEqual(result.get("assignedEngineer", {}).get("engineerId"), 102)

    def test_02_ticket_successfully_updated_in_db(self):
        # Confirm mock ticket state was modified: assignedToId=102, status='ASSIGNED'
        context = {
            "ticketId": 1041,
            "category": "SOFTWARE",
            "priority": "MEDIUM",
            "engineers": self.sample_engineers,
            "executeAssignment": True,
            "mock_db": self._get_mock_db()
        }
        self.routing_service.route_ticket(context)

        ticket_record = self.mock_tickets[1041]
        self.assertEqual(ticket_record["assignedToId"], 102)
        self.assertEqual(ticket_record["status"], "ASSIGNED")

    def test_03_correct_engineer_assigned(self):
        # Selected engineer matches lowest workload
        context = {
            "ticketId": 1041,
            "category": "SOFTWARE",
            "priority": "LOW",
            "engineers": self.sample_engineers,
            "executeAssignment": True,
            "mock_db": self._get_mock_db()
        }
        result = self.routing_service.route_ticket(context)

        assigned_eng = result.get("assignedEngineer")
        self.assertEqual(assigned_eng.get("engineerId"), 102)
        self.assertEqual(assigned_eng.get("name"), "Engineer B")

    def test_04_correct_team_validation(self):
        # Engineer belonging to assignedTeam is selected
        context = {
            "ticketId": 1041,
            "category": "SOFTWARE",
            "priority": "HIGH",
            "engineers": self.sample_engineers,
            "executeAssignment": True,
            "mock_db": self._get_mock_db()
        }
        result = self.routing_service.route_ticket(context)

        self.assertEqual(result.get("assignedTeam"), "Software Support")

    def test_05_non_support_user_rejected(self):
        # Passing an employee user ID (108) manually fails validation
        result = self.routing_service._execute_mysql_assignment(
            ticket_id=1041,
            engineer_id=108,
            assigned_team="Software Support",
            mock_db=self._get_mock_db()
        )

        self.assertEqual(result.get("routingDecision"), "ASSIGNMENT_FAILED")
        self.assertEqual(result.get("assignmentStatus"), "NOT_ASSIGNED")
        self.assertIn("not an eligible support engineer", result.get("reason", ""))

    def test_06_non_existent_engineer_rejected(self):
        # Non-existent engineer ID 999 -> ASSIGNMENT_FAILED
        result = self.routing_service._execute_mysql_assignment(
            ticket_id=1041,
            engineer_id=999,
            assigned_team="Software Support",
            mock_db=self._get_mock_db()
        )

        self.assertEqual(result.get("routingDecision"), "ASSIGNMENT_FAILED")
        self.assertEqual(result.get("assignmentStatus"), "NOT_ASSIGNED")
        self.assertIn("could not be found", result.get("reason", ""))

    def test_07_non_existent_ticket_rejected(self):
        # Non-existent ticket ID 9999 -> ASSIGNMENT_FAILED
        context = {
            "ticketId": 9999,
            "category": "SOFTWARE",
            "priority": "HIGH",
            "engineers": self.sample_engineers,
            "executeAssignment": True,
            "mock_db": self._get_mock_db()
        }
        result = self.routing_service.route_ticket(context)

        self.assertEqual(result.get("routingDecision"), "ASSIGNMENT_FAILED")
        self.assertEqual(result.get("assignmentStatus"), "NOT_ASSIGNED")
        self.assertIn("Ticket could not be found", result.get("reason", ""))

    def test_08_already_assigned_ticket_not_overwritten(self):
        # Ticket 1042 is already assigned to 101 -> ALREADY_ASSIGNED, UNCHANGED
        context = {
            "ticketId": 1042,
            "category": "SOFTWARE",
            "priority": "HIGH",
            "engineers": self.sample_engineers,
            "executeAssignment": True,
            "mock_db": self._get_mock_db()
        }
        result = self.routing_service.route_ticket(context)

        self.assertEqual(result.get("routingDecision"), "ALREADY_ASSIGNED")
        self.assertEqual(result.get("assignmentStatus"), "UNCHANGED")
        self.assertIn("already assigned", result.get("reason", ""))

        # Verify assignment was not overwritten
        self.assertEqual(self.mock_tickets[1042]["assignedToId"], 101)

    def test_09_critical_ticket_not_automatically_assigned(self):
        # CRITICAL ticket -> PRIORITY_ESCALATION_REQUIRED, NOT_ASSIGNED, requiresEscalation=True
        context = {
            "ticketId": 1044,
            "category": "SOFTWARE",
            "priority": "CRITICAL",
            "engineers": self.sample_engineers,
            "executeAssignment": True,
            "mock_db": self._get_mock_db()
        }
        result = self.routing_service.route_ticket(context)

        self.assertEqual(result.get("routingDecision"), "PRIORITY_ESCALATION_REQUIRED")
        self.assertEqual(result.get("assignmentStatus"), "NOT_ASSIGNED")
        self.assertTrue(result.get("requiresEscalation"))

        # Verify ticket was not assigned in database
        self.assertIsNone(self.mock_tickets[1044]["assignedToId"])

    def test_10_escalation_required_decision_not_assigned(self):
        # Confirm no DB update occurs when requiresEscalation is True
        context = {
            "ticketId": 1044,
            "category": "SOFTWARE",
            "priority": "CRITICAL",
            "executeAssignment": True,
            "mock_db": self._get_mock_db()
        }
        self.routing_service.route_ticket(context)
        self.assertIsNone(self.mock_tickets[1044]["assignedToId"])

    def test_11_assignment_failure_does_not_partially_modify_ticket(self):
        # Ticket 1041 state remains OPEN if assignment fails (e.g. invalid engineer)
        self.routing_service._execute_mysql_assignment(
            ticket_id=1041,
            engineer_id=999,
            assigned_team="Software Support",
            mock_db=self._get_mock_db()
        )
        self.assertIsNone(self.mock_tickets[1041]["assignedToId"])
        self.assertEqual(self.mock_tickets[1041]["status"], "OPEN")

    def test_12_successful_assignment_payload_response(self):
        # Response contains complete payload structure per specification
        context = {
            "ticketId": 1041,
            "category": "SOFTWARE",
            "priority": "HIGH",
            "engineers": self.sample_engineers,
            "executeAssignment": True,
            "mock_db": self._get_mock_db()
        }
        result = self.routing_service.route_ticket(context)

        self.assertIn("ticketId", result)
        self.assertIn("assignedTeam", result)
        self.assertIn("assignedEngineer", result)
        self.assertEqual(result.get("routingDecision"), "TICKET_ASSIGNED")
        self.assertEqual(result.get("assignmentStatus"), "ASSIGNED")
        self.assertFalse(result.get("requiresEscalation"))


if __name__ == "__main__":
    unittest.main()
