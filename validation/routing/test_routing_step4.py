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


class TestRoutingStep4(unittest.TestCase):

    def setUp(self):
        self.routing_service = RoutingService()

        # Registered support engineers sample data
        self.sample_engineers = [
            {"id": 101, "name": "Engineer A", "role": "SUPPORT", "team": "Software Support", "activeTicketCount": 8},
            {"id": 102, "name": "Engineer B", "role": "SUPPORT", "team": "Software Support", "activeTicketCount": 3},
            {"id": 103, "name": "Engineer C", "role": "SUPPORT", "team": "Software Support", "activeTicketCount": 5},
            {"id": 104, "name": "Engineer D", "role": "SUPPORT", "team": "Network Support", "activeTicketCount": 2},
        ]

    def test_01_low_priority_workload_routing(self):
        # LOW priority -> normal workload selection -> Engineer B (102, activeCount=3)
        context = {
            "ticketId": 1041,
            "category": "SOFTWARE",
            "priority": "LOW",
            "engineers": self.sample_engineers
        }
        result = self.routing_service.route_ticket(context)

        print("[RoutingAgent Step 4 - Test 1 LOW Priority]")
        print(f"Decision: {result.get('routingDecision')}")
        print(f"Selected engineer: {result.get('selectedEngineer')}")
        print("-" * 50)

        self.assertEqual(result.get("assignedTeam"), "Software Support")
        self.assertEqual(result.get("routingDecision"), "ENGINEER_SELECTED")
        self.assertFalse(result.get("requiresEscalation"))

        selected = result.get("selectedEngineer")
        self.assertIsNotNone(selected)
        self.assertEqual(selected.get("engineerId"), 102)

    def test_02_medium_priority_workload_routing(self):
        # MEDIUM priority -> normal workload selection -> Engineer B (102, activeCount=3)
        context = {
            "ticketId": 1042,
            "category": "SOFTWARE",
            "priority": "MEDIUM",
            "engineers": self.sample_engineers
        }
        result = self.routing_service.route_ticket(context)

        self.assertEqual(result.get("assignedTeam"), "Software Support")
        self.assertEqual(result.get("routingDecision"), "ENGINEER_SELECTED")
        self.assertFalse(result.get("requiresEscalation"))

        selected = result.get("selectedEngineer")
        self.assertIsNotNone(selected)
        self.assertEqual(selected.get("engineerId"), 102)

    def test_03_high_priority_aware_routing(self):
        # HIGH priority -> HIGH_PRIORITY_ENGINEER_SELECTED -> Engineer B (102, activeCount=3)
        context = {
            "ticketId": 1043,
            "category": "SOFTWARE",
            "priority": "HIGH",
            "engineers": self.sample_engineers
        }
        result = self.routing_service.route_ticket(context)

        self.assertEqual(result.get("assignedTeam"), "Software Support")
        self.assertEqual(result.get("routingDecision"), "HIGH_PRIORITY_ENGINEER_SELECTED")
        self.assertFalse(result.get("requiresEscalation"))

        selected = result.get("selectedEngineer")
        self.assertIsNotNone(selected)
        self.assertEqual(selected.get("engineerId"), 102)

    def test_04_critical_priority_escalation(self):
        # CRITICAL priority -> PRIORITY_ESCALATION_REQUIRED, selectedEngineer=None, requiresEscalation=True
        context = {
            "ticketId": 1044,
            "category": "SOFTWARE",
            "priority": "CRITICAL",
            "engineers": self.sample_engineers
        }
        result = self.routing_service.route_ticket(context)

        self.assertEqual(result.get("assignedTeam"), "Software Support")
        self.assertEqual(result.get("routingDecision"), "PRIORITY_ESCALATION_REQUIRED")
        self.assertTrue(result.get("requiresEscalation"))
        self.assertIsNone(result.get("selectedEngineer"))

    def test_05_missing_priority(self):
        # Missing priority (priority=None) -> INVALID_PRIORITY
        context = {
            "ticketId": 1045,
            "category": "SOFTWARE",
            "priority": None,
            "engineers": self.sample_engineers
        }
        result = self.routing_service.route_ticket(context)

        self.assertEqual(result.get("routingDecision"), "INVALID_PRIORITY")
        self.assertIsNone(result.get("selectedEngineer"))
        self.assertFalse(result.get("requiresEscalation"))

    def test_06_invalid_priority(self):
        # Invalid priority string -> INVALID_PRIORITY
        context = {
            "ticketId": 1046,
            "category": "SOFTWARE",
            "priority": "SUPER_URGENT",
            "engineers": self.sample_engineers
        }
        result = self.routing_service.route_ticket(context)

        self.assertEqual(result.get("routingDecision"), "INVALID_PRIORITY")
        self.assertIsNone(result.get("selectedEngineer"))
        self.assertFalse(result.get("requiresEscalation"))

    def test_07_no_eligible_engineers(self):
        # No engineers for team -> NO_ENGINEER_AVAILABLE
        context = {
            "ticketId": 1047,
            "category": "OTHER",
            "priority": "HIGH",
            "engineers": self.sample_engineers
        }
        result = self.routing_service.route_ticket(context)

        self.assertEqual(result.get("assignedTeam"), "General IT Support")
        self.assertEqual(result.get("routingDecision"), "NO_ENGINEER_AVAILABLE")
        self.assertIsNone(result.get("selectedEngineer"))
        self.assertFalse(result.get("requiresEscalation"))

    def test_08_equal_workload_tie_breaking(self):
        # Engineer A (101) = 3 active, Engineer B (102) = 3 active -> Tie-breaker selects 101
        engineers = [
            {"id": 102, "name": "Engineer B", "role": "SUPPORT", "team": "Software Support", "activeTicketCount": 3},
            {"id": 101, "name": "Engineer A", "role": "SUPPORT", "team": "Software Support", "activeTicketCount": 3},
        ]
        context = {
            "ticketId": 1048,
            "category": "SOFTWARE",
            "priority": "HIGH",
            "engineers": engineers
        }
        result = self.routing_service.route_ticket(context)

        selected = result.get("selectedEngineer")
        self.assertEqual(selected.get("engineerId"), 101)

    def test_09_step3_regression_workload_calculation(self):
        # Regression check: lowest workload selected
        context = {
            "ticketId": 1049,
            "category": "SOFTWARE",
            "priority": "MEDIUM",
            "engineers": self.sample_engineers
        }
        result = self.routing_service.route_ticket(context)

        selected = result.get("selectedEngineer")
        self.assertEqual(selected.get("engineerId"), 102)

    def test_10_step2_regression_team_matching(self):
        # Regression check: Network category matches Network team engineer
        context = {
            "ticketId": 1050,
            "category": "NETWORK",
            "priority": "HIGH",
            "engineers": self.sample_engineers
        }
        result = self.routing_service.route_ticket(context)

        self.assertEqual(result.get("assignedTeam"), "Network Support")
        selected = result.get("selectedEngineer")
        self.assertEqual(selected.get("engineerId"), 104)

    def test_11_step1_regression_category_mapping(self):
        # Regression check: VPN maps to Network Support
        context = {
            "ticketId": 1051,
            "category": "VPN",
            "priority": "LOW",
            "engineers": self.sample_engineers
        }
        result = self.routing_service.route_ticket(context)

        self.assertEqual(result.get("assignedTeam"), "Network Support")
        self.assertEqual(result.get("teamDecision"), "TEAM_IDENTIFIED")


if __name__ == "__main__":
    unittest.main()
