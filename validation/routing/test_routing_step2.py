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


class TestRoutingStep2(unittest.TestCase):

    def setUp(self):
        self.routing_service = RoutingService()

        # Sample test engineer database (registered support engineers)
        self.sample_engineers = [
            {"id": 101, "name": "Engineer A", "role": "SUPPORT", "team": "Software Support"},
            {"id": 102, "name": "Engineer B", "role": "SUPPORT", "team": "Software Support"},
            {"id": 103, "name": "Engineer C", "role": "SUPPORT", "team": "Network Support"},
            {"id": 104, "name": "Engineer D", "role": "SUPPORT", "team": "Network Support"},
            {"id": 105, "name": "Engineer E", "role": "SUPPORT", "team": "Hardware Support"},
            {"id": 106, "name": "Engineer F", "role": "SUPPORT", "team": "Email Support"},
            {"id": 107, "name": "Engineer G", "role": "SUPPORT", "team": "Access Management"},
            {"id": 108, "name": "Employee User", "role": "EMPLOYEE", "team": "Software Support"}, # non-support user
        ]

    def _run_test(self, ticket_id, category, expected_team, expected_engineer_ids, expected_decision):
        context = {
            "ticketId": ticket_id,
            "category": category,
            "priority": "MEDIUM",
            "engineers": self.sample_engineers
        }
        result = self.routing_service.route_ticket(context)

        print("[RoutingAgent Step 2]")
        print(f"Received ticket: {result.get('ticketId')}")
        print(f"Category: {result.get('category')}")
        print(f"Assigned team: {result.get('assignedTeam')}")
        print(f"Eligible engineers: {result.get('eligibleEngineers')}")
        print(f"Decision: {result.get('routingDecision')}")
        print("-" * 50)

        self.assertEqual(result.get("assignedTeam"), expected_team)
        self.assertIn(result.get("routingDecision"), ["ENGINEERS_IDENTIFIED", "ENGINEER_SELECTED"])

        retrieved_ids = [eng["engineerId"] for eng in result.get("eligibleEngineers", [])]
        self.assertEqual(sorted(retrieved_ids), sorted(expected_engineer_ids))

    def test_01_software_team_multiple_engineers(self):
        self._run_test(1041, "SOFTWARE", "Software Support", [101, 102], "ENGINEERS_IDENTIFIED")

    def test_02_network_team_multiple_engineers(self):
        self._run_test(1042, "NETWORK", "Network Support", [103, 104], "ENGINEERS_IDENTIFIED")

    def test_03_vpn_maps_to_network_team(self):
        self._run_test(1043, "VPN", "Network Support", [103, 104], "ENGINEERS_IDENTIFIED")

    def test_04_hardware_team(self):
        self._run_test(1044, "HARDWARE", "Hardware Support", [105], "ENGINEERS_IDENTIFIED")

    def test_05_email_team(self):
        self._run_test(1045, "EMAIL", "Email Support", [106], "ENGINEERS_IDENTIFIED")

    def test_06_password_maps_to_access_management(self):
        self._run_test(1046, "PASSWORD", "Access Management", [107], "ENGINEERS_IDENTIFIED")

    def test_07_team_with_no_engineers(self):
        context = {
            "ticketId": 1047,
            "category": "OTHER",
            "priority": "MEDIUM",
            "engineers": self.sample_engineers
        }
        result = self.routing_service.route_ticket(context)
        self.assertEqual(result.get("assignedTeam"), "General IT Support")
        self.assertEqual(result.get("eligibleEngineers"), [])
        self.assertEqual(result.get("routingDecision"), "NO_ENGINEER_AVAILABLE")

    def test_08_unknown_category_default_team(self):
        context = {
            "ticketId": 1048,
            "category": "UNKNOWN_CATEGORY",
            "priority": "MEDIUM",
            "engineers": self.sample_engineers
        }
        result = self.routing_service.route_ticket(context)
        self.assertEqual(result.get("assignedTeam"), "General IT Support")
        self.assertEqual(result.get("eligibleEngineers"), [])
        self.assertEqual(result.get("routingDecision"), "NO_ENGINEER_AVAILABLE")

    def test_09_verify_exclusion_of_other_teams(self):
        context = {
            "ticketId": 1049,
            "category": "SOFTWARE",
            "priority": "MEDIUM",
            "engineers": self.sample_engineers
        }
        result = self.routing_service.route_ticket(context)
        retrieved_ids = [eng["engineerId"] for eng in result.get("eligibleEngineers", [])]

        self.assertNotIn(103, retrieved_ids)
        self.assertNotIn(104, retrieved_ids)
        self.assertNotIn(105, retrieved_ids)
        self.assertNotIn(108, retrieved_ids)


if __name__ == "__main__":
    unittest.main()
