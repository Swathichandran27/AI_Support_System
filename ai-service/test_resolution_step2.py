import unittest
from fastapi.testclient import TestClient

from app import app
from services.risk_assessment_service import RiskAssessmentService


class TestResolutionAgentStep2(unittest.TestCase):

    def setUp(self):
        self.client = TestClient(app)
        self.risk_service = RiskAssessmentService()

    def test_case_1_low_risk(self):
        """TEST 1 — LOW: CLEAR_TEAMS_CACHE (safe properties -> LOW risk, automationAllowed=true)"""
        payload = {
            "action": "CLEAR_TEAMS_CACHE",
            "reversible": True,
            "requiresAdmin": False,
            "affectsSystemConfiguration": False,
            "affectsUserData": False,
            "affectsMultipleUsers": False,
            "serviceImpact": "LOW"
        }

        result = self.risk_service.assess_risk(payload)
        self.assertEqual(result["action"], "CLEAR_TEAMS_CACHE")
        self.assertEqual(result["riskLevel"], "LOW")
        self.assertTrue(result["automationAllowed"])
        self.assertFalse(result["requiresApproval"])

        # Test API endpoint
        response = self.client.post("/assessRisk", json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["riskLevel"], "LOW")
        self.assertTrue(data["automationAllowed"])
        self.assertFalse(data["requiresApproval"])

    def test_case_2_medium_risk(self):
        """TEST 2 — MEDIUM: RESTART_SERVICE (requiresAdmin=true, serviceImpact=MEDIUM -> MEDIUM risk)"""
        payload = {
            "action": "RESTART_SERVICE",
            "reversible": True,
            "requiresAdmin": True,
            "affectsSystemConfiguration": False,
            "affectsUserData": False,
            "affectsMultipleUsers": False,
            "serviceImpact": "MEDIUM"
        }

        result = self.risk_service.assess_risk(payload)
        self.assertEqual(result["action"], "RESTART_SERVICE")
        self.assertEqual(result["riskLevel"], "MEDIUM")
        self.assertFalse(result["automationAllowed"])
        self.assertTrue(result["requiresApproval"])

        # Test API endpoint
        response = self.client.post("/assessRisk", json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["riskLevel"], "MEDIUM")
        self.assertFalse(data["automationAllowed"])
        self.assertTrue(data["requiresApproval"])

    def test_case_3_high_risk(self):
        """TEST 3 — HIGH: MODIFY_WINDOWS_REGISTRY (affectsConfig=true, serviceImpact=HIGH -> HIGH risk)"""
        payload = {
            "action": "MODIFY_WINDOWS_REGISTRY",
            "reversible": False,
            "requiresAdmin": True,
            "affectsSystemConfiguration": True,
            "affectsUserData": False,
            "affectsMultipleUsers": False,
            "serviceImpact": "HIGH"
        }

        result = self.risk_service.assess_risk(payload)
        self.assertEqual(result["action"], "MODIFY_WINDOWS_REGISTRY")
        self.assertEqual(result["riskLevel"], "HIGH")
        self.assertFalse(result["automationAllowed"])

        # Test API endpoint
        response = self.client.post("/assessRisk", json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["riskLevel"], "HIGH")
        self.assertFalse(data["automationAllowed"])

    def test_case_4_unknown_new_action_low_risk(self):
        """TEST 4 — UNKNOWN NEW ACTION: RESET_ONEDRIVE_SYNC (Unseen action name with safe properties -> LOW risk)"""
        payload = {
            "action": "RESET_ONEDRIVE_SYNC",
            "reversible": True,
            "requiresAdmin": False,
            "affectsSystemConfiguration": False,
            "affectsUserData": False,
            "affectsMultipleUsers": False,
            "serviceImpact": "LOW"
        }

        result = self.risk_service.assess_risk(payload)
        self.assertEqual(result["action"], "RESET_ONEDRIVE_SYNC")
        self.assertEqual(result["riskLevel"], "LOW")
        self.assertTrue(result["automationAllowed"])
        self.assertFalse(result["requiresApproval"])

    def test_case_5_insufficient_information(self):
        """TEST 5 — INSUFFICIENT INFORMATION: UNKNOWN_OPERATION (None properties -> UNKNOWN risk, automationAllowed=false)"""
        payload = {
            "action": "UNKNOWN_OPERATION",
            "reversible": None,
            "requiresAdmin": None,
            "affectsSystemConfiguration": None,
            "affectsUserData": None,
            "affectsMultipleUsers": None,
            "serviceImpact": "UNKNOWN"
        }

        result = self.risk_service.assess_risk(payload)
        self.assertEqual(result["action"], "UNKNOWN_OPERATION")
        self.assertEqual(result["riskLevel"], "UNKNOWN")
        self.assertFalse(result["automationAllowed"])
        self.assertTrue(result["requiresApproval"])
        self.assertEqual(result["reason"], "Insufficient safety information to approve automatic execution.")

    def test_case_6_new_safe_action_different_name(self):
        """TEST 6 — NEW SAFE ACTION: CLEAR_APPLICATION_CACHE (Property-based check -> LOW risk)"""
        payload = {
            "action": "CLEAR_APPLICATION_CACHE",
            "reversible": True,
            "requiresAdmin": False,
            "affectsSystemConfiguration": False,
            "affectsUserData": False,
            "affectsMultipleUsers": False,
            "serviceImpact": "LOW"
        }

        result = self.risk_service.assess_risk(payload)
        self.assertEqual(result["action"], "CLEAR_APPLICATION_CACHE")
        self.assertEqual(result["riskLevel"], "LOW")
        self.assertTrue(result["automationAllowed"])


if __name__ == "__main__":
    unittest.main()
