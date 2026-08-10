import unittest
from unittest.mock import MagicMock
from fastapi.testclient import TestClient

from app import app
from services.resolution_generation_service import ResolutionGenerationService
from services.resolution_service import ResolutionService
from services.risk_assessment_service import RiskAssessmentService


class TestResolutionIntegration(unittest.TestCase):

    def setUp(self):
        self.client = TestClient(app)
        self.risk_service = RiskAssessmentService()

    def test_1_no_kb_solution_llm_low_risk(self):
        """TEST 1: No KB solution -> LLM -> LOW risk -> decision: AUTOMATE, status: RESOLUTION_READY"""
        gen_service = ResolutionGenerationService()
        mock_response = MagicMock()
        mock_response.text = """
        {
            "action": "CLEAR_TEAMS_CACHE",
            "steps": ["Close Microsoft Teams", "Clear the Teams cache", "Restart Microsoft Teams"],
            "reversible": true,
            "requiresAdmin": false,
            "affectsSystemConfiguration": false,
            "affectsUserData": false,
            "affectsMultipleUsers": false,
            "serviceImpact": "LOW",
            "explanation": "Clearing cache is safe and low impact."
        }
        """
        mock_client = MagicMock()
        mock_client.models.generate_content.return_value = mock_response
        gen_service.client = mock_client

        res_service = ResolutionService(generation_service=gen_service, risk_service=self.risk_service)

        payload = {
            "ticketId": 1042,
            "issue": "Teams freezes whenever I share my screen",
            "category": "SOFTWARE",
            "priority": "MEDIUM",
            "knowledgeSolutionFound": False,
            "knowledgeSolutionRelevant": False,
            "similarityScore": 0.42,
            "previousResolution": None,
            "previousResolutionFailed": False
        }

        result = res_service.resolve(payload)

        self.assertEqual(result["ticketId"], 1042)
        self.assertEqual(result["decision"], "AUTOMATE")
        self.assertEqual(result["riskLevel"], "LOW")
        self.assertTrue(result["automationAllowed"])
        self.assertEqual(result["automationAction"], "CLEAR_TEAMS_CACHE")
        self.assertFalse(result["requiresApproval"])
        self.assertEqual(result["status"], "RESOLUTION_READY")

    def test_2_no_kb_solution_llm_medium_risk(self):
        """TEST 2: No KB solution -> LLM -> MEDIUM risk -> decision: REQUIRES_APPROVAL"""
        gen_service = ResolutionGenerationService()
        mock_response = MagicMock()
        mock_response.text = """
        {
            "action": "RESTART_SPOOLER_SERVICE",
            "steps": ["Open Services", "Restart Print Spooler"],
            "reversible": true,
            "requiresAdmin": true,
            "affectsSystemConfiguration": false,
            "affectsUserData": false,
            "affectsMultipleUsers": false,
            "serviceImpact": "MEDIUM",
            "explanation": "Service restart requires admin elevation."
        }
        """
        mock_client = MagicMock()
        mock_client.models.generate_content.return_value = mock_response
        gen_service.client = mock_client

        res_service = ResolutionService(generation_service=gen_service, risk_service=self.risk_service)

        payload = {
            "ticketId": 1043,
            "issue": "Printer queue stuck",
            "knowledgeSolutionFound": False
        }

        result = res_service.resolve(payload)

        self.assertEqual(result["decision"], "REQUIRES_APPROVAL")
        self.assertEqual(result["riskLevel"], "MEDIUM")
        self.assertFalse(result["automationAllowed"])
        self.assertIsNone(result["automationAction"])
        self.assertTrue(result["requiresApproval"])
        self.assertEqual(result["status"], "APPROVAL_REQUIRED")

    def test_3_no_kb_solution_llm_high_risk(self):
        """TEST 3: No KB solution -> LLM -> HIGH risk -> decision: HUMAN_REVIEW_REQUIRED"""
        gen_service = ResolutionGenerationService()
        mock_response = MagicMock()
        mock_response.text = """
        {
            "action": "MODIFY_WINDOWS_REGISTRY",
            "steps": ["Open regedit", "Delete key HKLM\\\\Software\\\\Policies"],
            "reversible": false,
            "requiresAdmin": true,
            "affectsSystemConfiguration": true,
            "affectsUserData": false,
            "affectsMultipleUsers": false,
            "serviceImpact": "HIGH",
            "explanation": "Registry modification has high system impact."
        }
        """
        mock_client = MagicMock()
        mock_client.models.generate_content.return_value = mock_response
        gen_service.client = mock_client

        res_service = ResolutionService(generation_service=gen_service, risk_service=self.risk_service)

        payload = {
            "ticketId": 1044,
            "issue": "System policy error",
            "knowledgeSolutionFound": False
        }

        result = res_service.resolve(payload)

        self.assertEqual(result["decision"], "HUMAN_REVIEW_REQUIRED")
        self.assertEqual(result["riskLevel"], "HIGH")
        self.assertFalse(result["automationAllowed"])
        self.assertIsNone(result["automationAction"])
        self.assertEqual(result["status"], "HUMAN_REVIEW_REQUIRED")

    def test_4_missing_safety_information_unknown_risk(self):
        """TEST 4: Missing safety info -> UNKNOWN risk -> decision: REQUIRES_APPROVAL"""
        gen_service = ResolutionGenerationService()
        mock_response = MagicMock()
        mock_response.text = """
        {
            "action": "EXECUTE_CUSTOM_SCRIPT",
            "steps": ["Run script.sh"],
            "reversible": null,
            "requiresAdmin": null,
            "affectsSystemConfiguration": null,
            "affectsUserData": null,
            "affectsMultipleUsers": null,
            "serviceImpact": "UNKNOWN",
            "explanation": "Safety properties unknown."
        }
        """
        mock_client = MagicMock()
        mock_client.models.generate_content.return_value = mock_response
        gen_service.client = mock_client

        res_service = ResolutionService(generation_service=gen_service, risk_service=self.risk_service)

        payload = {
            "ticketId": 1045,
            "issue": "Custom script needed",
            "knowledgeSolutionFound": False
        }

        result = res_service.resolve(payload)

        self.assertEqual(result["decision"], "REQUIRES_APPROVAL")
        self.assertEqual(result["riskLevel"], "UNKNOWN")
        self.assertFalse(result["automationAllowed"])
        self.assertTrue(result["requiresApproval"])
        self.assertEqual(result["status"], "APPROVAL_REQUIRED")

    def test_5_previous_resolution_failed_alternative_requested(self):
        """TEST 5: Previous resolution failed -> Alternative resolution requested from LLM"""
        gen_service = ResolutionGenerationService()
        mock_response = MagicMock()
        mock_response.text = """
        {
            "action": "RESET_NETWORK_ADAPTER",
            "steps": ["Disable network card", "Re-enable network card"],
            "reversible": true,
            "requiresAdmin": false,
            "affectsSystemConfiguration": false,
            "affectsUserData": false,
            "affectsMultipleUsers": false,
            "serviceImpact": "LOW",
            "explanation": "Reset network adapter."
        }
        """
        mock_client = MagicMock()
        mock_client.models.generate_content.return_value = mock_response
        gen_service.client = mock_client

        res_service = ResolutionService(generation_service=gen_service, risk_service=self.risk_service)

        payload = {
            "ticketId": 1046,
            "issue": "Teams freezes during screen sharing",
            "category": "SOFTWARE",
            "priority": "MEDIUM",
            "knowledgeSolutionFound": True,
            "knowledgeSolutionRelevant": True,
            "previousResolution": "Clear Teams Cache",
            "previousResolutionFailed": True
        }

        result = res_service.resolve(payload)

        # Check prompt contains failed resolution notice
        prompt_sent = mock_client.models.generate_content.call_args[1]["contents"]
        self.assertIn("NOTE: A previously attempted resolution ('Clear Teams Cache') FAILED", prompt_sent)

        self.assertEqual(result["decision"], "AUTOMATE")
        self.assertEqual(result["riskLevel"], "LOW")
        self.assertTrue(result["automationAllowed"])

    def test_6_gemini_unavailable_safe_failure(self):
        """TEST 6: Gemini unavailable -> Safe failure with riskLevel: UNKNOWN"""
        gen_service = ResolutionGenerationService()
        gen_service.client = None

        res_service = ResolutionService(generation_service=gen_service, risk_service=self.risk_service)

        payload = {
            "ticketId": 1047,
            "issue": "Teams freezing",
            "knowledgeSolutionFound": False
        }

        result = res_service.resolve(payload)

        self.assertEqual(result["decision"], "REQUIRES_NEW_RESOLUTION")
        self.assertEqual(result["riskLevel"], "UNKNOWN")
        self.assertFalse(result["automationAllowed"])
        self.assertTrue(result["requiresApproval"])

    def test_7_existing_kb_solution_bypasses_llm(self):
        """TEST 7: Existing KB solution -> USE_KB_RESOLUTION, does not call LLM"""
        gen_service = ResolutionGenerationService()
        mock_client = MagicMock()
        gen_service.client = mock_client

        res_service = ResolutionService(generation_service=gen_service, risk_service=self.risk_service)

        payload = {
            "ticketId": 1048,
            "issue": "Outlook is not opening",
            "category": "EMAIL",
            "priority": "HIGH",
            "knowledgeSolutionFound": True,
            "knowledgeSolutionRelevant": True,
            "previousResolution": "Repair Microsoft Office",
            "previousResolutionFailed": False
        }

        result = res_service.resolve(payload)

        # Verify LLM was NOT called
        mock_client.models.generate_content.assert_not_called()

        self.assertEqual(result["ticketId"], 1048)
        self.assertEqual(result["decision"], "USE_KB_RESOLUTION")
        self.assertEqual(result["riskLevel"], "LOW")
        self.assertFalse(result["automationAllowed"])
        self.assertEqual(result["status"], "KB_RESOLUTION_AVAILABLE")


if __name__ == "__main__":
    unittest.main()
