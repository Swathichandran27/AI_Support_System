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


class TestRoutingStep1(unittest.TestCase):

    def setUp(self):
        self.routing_service = RoutingService()

    def _run_test(self, ticket_id, category, expected_team, expected_decision):
        context = {
            "ticketId": ticket_id,
            "category": category
        }
        result = self.routing_service.route_ticket(context)

        print("[RoutingAgent]")
        print(f"Received ticket: {result.get('ticketId')}")
        print(f"Category: {result.get('category')}")
        print(f"Assigned team: {result.get('assignedTeam')}")
        print(f"Decision: {result.get('teamDecision')}")
        print("-" * 40)

        self.assertEqual(result.get("assignedTeam"), expected_team)
        self.assertEqual(result.get("teamDecision"), expected_decision)
        self.assertEqual(result.get("ticketId"), ticket_id)
        self.assertEqual(result.get("category"), category)

    def test_01_software(self):
        self._run_test(1041, "SOFTWARE", "Software Support", "TEAM_IDENTIFIED")

    def test_02_network(self):
        self._run_test(1042, "NETWORK", "Network Support", "TEAM_IDENTIFIED")

    def test_03_vpn(self):
        self._run_test(1043, "VPN", "Network Support", "TEAM_IDENTIFIED")

    def test_04_hardware(self):
        self._run_test(1044, "HARDWARE", "Hardware Support", "TEAM_IDENTIFIED")

    def test_05_email(self):
        self._run_test(1045, "EMAIL", "Email Support", "TEAM_IDENTIFIED")

    def test_06_password(self):
        self._run_test(1046, "PASSWORD", "Access Management", "TEAM_IDENTIFIED")

    def test_07_other(self):
        self._run_test(1047, "OTHER", "General IT Support", "TEAM_IDENTIFIED")

    def test_08_unknown_category(self):
        self._run_test(1048, "UNKNOWN_CATEGORY", "General IT Support", "DEFAULT_TEAM")


if __name__ == "__main__":
    unittest.main()
