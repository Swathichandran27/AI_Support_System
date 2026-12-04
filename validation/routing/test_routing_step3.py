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


class TestRoutingStep3(unittest.TestCase):

    def setUp(self):
        self.routing_service = RoutingService()

    def test_01_three_engineers_different_workloads(self):
        # Engineer A -> 8 active, Engineer B -> 3 active, Engineer C -> 5 active
        # Expect Engineer B (102, activeCount=3) to be selected
        engineers = [
            {"id": 101, "name": "Engineer A", "role": "SUPPORT", "team": "Software Support", "activeTicketCount": 8},
            {"id": 102, "name": "Engineer B", "role": "SUPPORT", "team": "Software Support", "activeTicketCount": 3},
            {"id": 103, "name": "Engineer C", "role": "SUPPORT", "team": "Software Support", "activeTicketCount": 5},
        ]
        context = {
            "ticketId": 1042,
            "category": "SOFTWARE",
            "priority": "MEDIUM",
            "engineers": engineers
        }
        result = self.routing_service.route_ticket(context)

        print("[RoutingAgent Step 3 - Test 1]")
        print(f"Assigned team: {result.get('assignedTeam')}")
        print(f"Eligible engineers: {result.get('eligibleEngineers')}")
        print(f"Selected engineer: {result.get('selectedEngineer')}")
        print(f"Decision: {result.get('routingDecision')}")
        print("-" * 50)

        self.assertEqual(result.get("assignedTeam"), "Software Support")
        self.assertIn(result.get("routingDecision"), ["ENGINEER_SELECTED", "HIGH_PRIORITY_ENGINEER_SELECTED"])

        selected = result.get("selectedEngineer")
        self.assertIsNotNone(selected)
        self.assertEqual(selected.get("engineerId"), 102)
        self.assertEqual(selected.get("name"), "Engineer B")
        self.assertEqual(selected.get("activeTicketCount"), 3)

    def test_02_lowest_workload_engineer_selected(self):
        # Engineer A -> 12 active, Engineer B -> 1 active
        engineers = [
            {"id": 101, "name": "Engineer A", "role": "SUPPORT", "team": "Network Support", "activeTicketCount": 12},
            {"id": 102, "name": "Engineer B", "role": "SUPPORT", "team": "Network Support", "activeTicketCount": 1},
        ]
        context = {
            "ticketId": 1043,
            "category": "NETWORK",
            "engineers": engineers
        }
        result = self.routing_service.route_ticket(context)

        selected = result.get("selectedEngineer")
        self.assertEqual(selected.get("engineerId"), 102)
        self.assertEqual(selected.get("activeTicketCount"), 1)

    def test_03_tie_breaking_lowest_engineer_id(self):
        # Engineer A (101) -> 3 active, Engineer B (102) -> 3 active (TIED)
        # Tie-breaker: lowest engineerId -> Engineer A (101)
        engineers = [
            {"id": 102, "name": "Engineer B", "role": "SUPPORT", "team": "Software Support", "activeTicketCount": 3},
            {"id": 101, "name": "Engineer A", "role": "SUPPORT", "team": "Software Support", "activeTicketCount": 3},
            {"id": 103, "name": "Engineer C", "role": "SUPPORT", "team": "Software Support", "activeTicketCount": 5},
        ]
        context = {
            "ticketId": 1044,
            "category": "SOFTWARE",
            "engineers": engineers
        }
        result = self.routing_service.route_ticket(context)

        selected = result.get("selectedEngineer")
        self.assertEqual(selected.get("engineerId"), 101)
        self.assertEqual(selected.get("name"), "Engineer A")

    def test_04_single_eligible_engineer(self):
        # Single engineer -> automatically selected
        engineers = [
            {"id": 105, "name": "Engineer E", "role": "SUPPORT", "team": "Hardware Support", "activeTicketCount": 4}
        ]
        context = {
            "ticketId": 1045,
            "category": "HARDWARE",
            "engineers": engineers
        }
        result = self.routing_service.route_ticket(context)

        selected = result.get("selectedEngineer")
        self.assertEqual(selected.get("engineerId"), 105)
        self.assertIn(result.get("routingDecision"), ["ENGINEER_SELECTED", "HIGH_PRIORITY_ENGINEER_SELECTED"])

    def test_05_no_eligible_engineers(self):
        # Empty engineers list -> NO_ENGINEER_AVAILABLE, selectedEngineer is None
        context = {
            "ticketId": 1046,
            "category": "OTHER",
            "engineers": []
        }
        result = self.routing_service.route_ticket(context)

        self.assertIsNone(result.get("selectedEngineer"))
        self.assertEqual(result.get("routingDecision"), "NO_ENGINEER_AVAILABLE")

    def test_06_engineer_with_only_closed_resolved_tickets(self):
        # Engineer A has 10 tickets assigned, but all are RESOLVED or CLOSED -> active count = 0
        engineers = [
            {"id": 101, "name": "Engineer A", "role": "SUPPORT", "team": "Email Support"},
            {"id": 102, "name": "Engineer B", "role": "SUPPORT", "team": "Email Support"}
        ]
        tickets = [
            {"id": 1, "assignedToId": 101, "status": "RESOLVED"},
            {"id": 2, "assignedToId": 101, "status": "CLOSED"},
            {"id": 3, "assignedToId": 102, "status": "OPEN"},
            {"id": 4, "assignedToId": 102, "status": "IN_PROGRESS"},
        ]
        context = {
            "ticketId": 1047,
            "category": "EMAIL",
            "engineers": engineers,
            "tickets": tickets
        }
        result = self.routing_service.route_ticket(context)

        selected = result.get("selectedEngineer")
        self.assertEqual(selected.get("engineerId"), 101)
        self.assertEqual(selected.get("activeTicketCount"), 0)

    def test_07_mixed_active_and_completed_tickets(self):
        # Engineer A -> 2 active (OPEN, IN_PROGRESS), 3 completed (RESOLVED, CLOSED) => activeTicketCount = 2
        # Engineer B -> 1 active (ASSIGNED), 5 completed => activeTicketCount = 1
        engineers = [
            {"id": 101, "name": "Engineer A", "role": "SUPPORT", "team": "Access Management"},
            {"id": 102, "name": "Engineer B", "role": "SUPPORT", "team": "Access Management"}
        ]
        tickets = [
            {"id": 1, "assignedToId": 101, "status": "OPEN"},
            {"id": 2, "assignedToId": 101, "status": "IN_PROGRESS"},
            {"id": 3, "assignedToId": 101, "status": "RESOLVED"},
            {"id": 4, "assignedToId": 101, "status": "CLOSED"},
            {"id": 5, "assignedToId": 101, "status": "CLOSED"},
            {"id": 6, "assignedToId": 102, "status": "ASSIGNED"},
            {"id": 7, "assignedToId": 102, "status": "RESOLVED"},
        ]
        context = {
            "ticketId": 1048,
            "category": "PASSWORD",
            "engineers": engineers,
            "tickets": tickets
        }
        result = self.routing_service.route_ticket(context)

        selected = result.get("selectedEngineer")
        self.assertEqual(selected.get("engineerId"), 102)
        self.assertEqual(selected.get("activeTicketCount"), 1)

    def test_08_verify_exclusion_of_other_teams(self):
        # Engineer C (Network, 0 active tickets) must NOT be selected for a Software ticket even if workload is lower
        engineers = [
            {"id": 101, "name": "Engineer A", "role": "SUPPORT", "team": "Software Support", "activeTicketCount": 2},
            {"id": 102, "name": "Engineer C", "role": "SUPPORT", "team": "Network Support", "activeTicketCount": 0},
        ]
        context = {
            "ticketId": 1049,
            "category": "SOFTWARE",
            "engineers": engineers
        }
        result = self.routing_service.route_ticket(context)

        selected = result.get("selectedEngineer")
        self.assertEqual(selected.get("engineerId"), 101)
        self.assertEqual(selected.get("activeTicketCount"), 2)


if __name__ == "__main__":
    unittest.main()
