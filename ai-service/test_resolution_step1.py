import sys
import unittest
from fastapi.testclient import TestClient

from app import app
from services.resolution_service import ResolutionService


class TestResolutionAgentStep1(unittest.TestCase):

    def setUp(self):
        self.client = TestClient(app)
        self.resolution_service = ResolutionService()

    def test_case_1_no_kb_solution(self):
        """TEST 1: No KB solution exists (knowledgeSolutionFound: false) -> REQUIRES_NEW_RESOLUTION"""
        payload = {
            "ticketId": 1042,
            "issue": "My Teams freezes whenever I share my screen.",
            "category": "SOFTWARE",
            "priority": "MEDIUM",
            "knowledgeSolutionFound": False,
            "knowledgeSolutionRelevant": False,
            "similarityScore": 0.43,
            "previousResolution": None,
            "previousResolutionFailed": False
        }

        # Direct service call test
        result_service = self.resolution_service.resolve(payload)
        self.assertEqual(result_service["decision"], "REQUIRES_NEW_RESOLUTION")
        self.assertEqual(result_service["riskLevel"], "UNKNOWN")
        self.assertFalse(result_service["automationAllowed"])
        self.assertIsNone(result_service["automationAction"])
        self.assertEqual(result_service["status"], "RESOLUTION_REQUIRED")
        self.assertEqual(result_service["reason"], "No relevant verified knowledge-base solution is available.")

        # API endpoint test
        response = self.client.post("/resolveTicket", json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["ticketId"], 1042)
        self.assertEqual(data["decision"], "REQUIRES_NEW_RESOLUTION")
        self.assertEqual(data["status"], "RESOLUTION_REQUIRED")

    def test_case_2_kb_solution_found_and_relevant(self):
        """TEST 2: Relevant KB solution exists (knowledgeSolutionFound: true, relevant: true) -> USE_KB_RESOLUTION"""
        payload = {
            "ticketId": 1043,
            "issue": "Outlook is not opening.",
            "category": "EMAIL",
            "priority": "HIGH",
            "knowledgeSolutionFound": True,
            "knowledgeSolutionRelevant": True,
            "similarityScore": 0.92,
            "previousResolution": "Repair Microsoft Office.",
            "previousResolutionFailed": False
        }

        # Direct service call test
        result_service = self.resolution_service.resolve(payload)
        self.assertEqual(result_service["decision"], "USE_KB_RESOLUTION")
        self.assertEqual(result_service["riskLevel"], "LOW")
        self.assertFalse(result_service["automationAllowed"])
        self.assertIsNone(result_service["automationAction"])
        self.assertEqual(result_service["status"], "KB_RESOLUTION_AVAILABLE")
        self.assertEqual(result_service["reason"], "A relevant verified knowledge-base solution is available.")

        # API endpoint test
        response = self.client.post("/resolveTicket", json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["ticketId"], 1043)
        self.assertEqual(data["decision"], "USE_KB_RESOLUTION")
        self.assertEqual(data["status"], "KB_RESOLUTION_AVAILABLE")

    def test_case_3_kb_solution_failed(self):
        """TEST 3: KB solution existed but failed (previousResolutionFailed: true) -> REQUIRES_ALTERNATIVE_RESOLUTION"""
        payload = {
            "ticketId": 1044,
            "issue": "Outlook is still not opening.",
            "category": "EMAIL",
            "priority": "HIGH",
            "knowledgeSolutionFound": True,
            "knowledgeSolutionRelevant": True,
            "similarityScore": 0.92,
            "previousResolution": "Repair Microsoft Office.",
            "previousResolutionFailed": True
        }

        # Direct service call test
        result_service = self.resolution_service.resolve(payload)
        self.assertEqual(result_service["decision"], "REQUIRES_ALTERNATIVE_RESOLUTION")
        self.assertEqual(result_service["riskLevel"], "UNKNOWN")
        self.assertFalse(result_service["automationAllowed"])
        self.assertIsNone(result_service["automationAction"])
        self.assertEqual(result_service["status"], "RESOLUTION_REQUIRED")
        self.assertEqual(result_service["reason"], "The previously provided knowledge-base solution did not resolve the issue.")

        # API endpoint test
        response = self.client.post("/resolveTicket", json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["ticketId"], 1044)
        self.assertEqual(data["decision"], "REQUIRES_ALTERNATIVE_RESOLUTION")
        self.assertEqual(data["status"], "RESOLUTION_REQUIRED")


if __name__ == "__main__":
    unittest.main()
