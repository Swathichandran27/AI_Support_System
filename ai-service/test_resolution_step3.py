import unittest
from unittest.mock import MagicMock

from services.resolution_generation_service import ResolutionGenerationService
from services.resolution_service import ResolutionService
from services.risk_assessment_service import RiskAssessmentService


class TestResolutionAgentStep3(unittest.TestCase):

    def setUp(self):
        self.risk_service = RiskAssessmentService()

    def test_1_valid_ticket_valid_gemini_json(self):
        """TEST 1: Valid ticket + valid Gemini JSON response (mocked)"""
        gen_service = ResolutionGenerationService()

        mock_json_response = """
        {
            "action": "CLEAR_TEAMS_CACHE",
            "steps": ["Close Microsoft Teams", "Clear the Teams cache", "Restart Microsoft Teams"],
            "reversible": true,
            "requiresAdmin": false,
            "affectsSystemConfiguration": false,
            "affectsUserData": false,
            "affectsMultipleUsers": false,
            "serviceImpact": "LOW",
            "explanation": "Clearing cache is reversible and low impact."
        }
        """
        mock_model_response = MagicMock()
        mock_model_response.text = mock_json_response

        mock_client = MagicMock()
        mock_client.models.generate_content.return_value = mock_model_response
        gen_service.client = mock_client

        context = {
            "ticketId": 1042,
            "title": "Teams freezes",
            "description": "Microsoft Teams freezes when sharing screen",
            "category": "SOFTWARE",
            "priority": "MEDIUM"
        }

        result = gen_service.generate_resolution(context)

        self.assertTrue(result["success"])
        self.assertEqual(result["action"], "CLEAR_TEAMS_CACHE")
        self.assertEqual(len(result["steps"]), 3)
        self.assertTrue(result["reversible"])
        self.assertFalse(result["requiresAdmin"])
        self.assertFalse(result["affectsSystemConfiguration"])
        self.assertFalse(result["affectsUserData"])
        self.assertFalse(result["affectsMultipleUsers"])
        self.assertEqual(result["serviceImpact"], "LOW")

    def test_2_new_ticket_no_kb_solution_end_to_end(self):
        """TEST 2: New ticket with no KB solution -> LLM candidate resolution generated & risk assessed"""
        gen_service = ResolutionGenerationService()

        mock_json_response = """
        {
            "action": "CLEAR_TEAMS_CACHE",
            "steps": ["Close Teams", "Clear Teams cache"],
            "reversible": true,
            "requiresAdmin": false,
            "affectsSystemConfiguration": false,
            "affectsUserData": false,
            "affectsMultipleUsers": false,
            "serviceImpact": "LOW",
            "explanation": "Safe cache clear."
        }
        """
        mock_model_response = MagicMock()
        mock_model_response.text = mock_json_response

        mock_client = MagicMock()
        mock_client.models.generate_content.return_value = mock_model_response
        gen_service.client = mock_client

        resolution_service = ResolutionService(generation_service=gen_service, risk_service=self.risk_service)

        context = {
            "ticketId": 1042,
            "issue": "Teams freezes during screen sharing",
            "knowledgeSolutionFound": False,
            "knowledgeSolutionRelevant": False,
            "previousResolutionFailed": False
        }

        res = resolution_service.resolve(context)

        self.assertEqual(res["ticketId"], 1042)
        self.assertEqual(res["decision"], "AUTOMATE")
        self.assertEqual(res["riskLevel"], "LOW")
        self.assertTrue(res["automationAllowed"])
        self.assertEqual(res["automationAction"], "CLEAR_TEAMS_CACHE")
        self.assertIn("suggestedResolution", res)
        self.assertEqual(res["suggestedResolution"]["action"], "CLEAR_TEAMS_CACHE")

    def test_3_llm_returns_unknown_null_safety_property(self):
        """TEST 3: LLM returns null for a safety property -> becomes None, RiskAssessmentService returns UNKNOWN"""
        gen_service = ResolutionGenerationService()

        mock_json_response = """
        {
            "action": "RUN_UNKNOWN_SCRIPT",
            "steps": ["Execute custom script"],
            "reversible": true,
            "requiresAdmin": null,
            "affectsSystemConfiguration": false,
            "affectsUserData": false,
            "affectsMultipleUsers": false,
            "serviceImpact": "UNKNOWN",
            "explanation": "Unsure if admin is required."
        }
        """
        mock_model_response = MagicMock()
        mock_model_response.text = mock_json_response

        mock_client = MagicMock()
        mock_client.models.generate_content.return_value = mock_model_response
        gen_service.client = mock_client

        resolution_service = ResolutionService(generation_service=gen_service, risk_service=self.risk_service)

        context = {
            "ticketId": 1045,
            "issue": "Custom script error",
            "knowledgeSolutionFound": False
        }

        res = resolution_service.resolve(context)

        self.assertEqual(res["riskLevel"], "UNKNOWN")
        self.assertFalse(res["automationAllowed"])
        self.assertTrue(res["requiresApproval"])
        self.assertEqual(res["decision"], "REQUIRES_APPROVAL")

    def test_4_invalid_json_from_llm(self):
        """TEST 4: Invalid JSON response from LLM -> safe fallback with success=false, serviceImpact=UNKNOWN"""
        gen_service = ResolutionGenerationService()

        mock_model_response = MagicMock()
        mock_model_response.text = "This is not valid JSON content"

        mock_client = MagicMock()
        mock_client.models.generate_content.return_value = mock_model_response
        gen_service.client = mock_client

        context = {"ticketId": 1046, "issue": "Corrupted response test"}

        gen_res = gen_service.generate_resolution(context)

        self.assertFalse(gen_res["success"])
        self.assertEqual(gen_res["serviceImpact"], "UNKNOWN")
        self.assertIsNone(gen_res["action"])

        resolution_service = ResolutionService(generation_service=gen_service, risk_service=self.risk_service)
        res = resolution_service.resolve(context)

        self.assertFalse(res["automationAllowed"])
        self.assertEqual(res["riskLevel"], "UNKNOWN")

    def test_5_gemini_unavailable(self):
        """TEST 5: Gemini client unavailable -> safe failure without inventing resolutions"""
        gen_service = ResolutionGenerationService()
        gen_service.client = None  # Simulate missing key / client failure

        context = {"ticketId": 1047, "issue": "Network offline"}

        gen_res = gen_service.generate_resolution(context)

        self.assertFalse(gen_res["success"])
        self.assertEqual(gen_res["error"], "Resolution generation service unavailable.")
        self.assertIsNone(gen_res["action"])

        resolution_service = ResolutionService(generation_service=gen_service, risk_service=self.risk_service)
        res = resolution_service.resolve(context)

        self.assertFalse(res["automationAllowed"])
        self.assertEqual(res["riskLevel"], "UNKNOWN")

    def test_6_previous_resolution_failed_alternative_requested(self):
        """TEST 6: Previous resolution failed -> context passed to LLM requesting alternative resolution"""
        gen_service = ResolutionGenerationService()

        mock_json_response = """
        {
            "action": "RESET_NETWORK_ADAPTER",
            "steps": ["Disable network adapter", "Enable network adapter"],
            "reversible": true,
            "requiresAdmin": true,
            "affectsSystemConfiguration": false,
            "affectsUserData": false,
            "affectsMultipleUsers": false,
            "serviceImpact": "MEDIUM",
            "explanation": "Alternative fix since restarting Teams failed."
        }
        """
        mock_model_response = MagicMock()
        mock_model_response.text = mock_json_response

        mock_client = MagicMock()
        mock_client.models.generate_content.return_value = mock_model_response
        gen_service.client = mock_client

        context = {
            "ticketId": 1048,
            "issue": "Teams freezes during screen sharing",
            "knowledgeSolutionFound": True,
            "previousResolution": "Restart Microsoft Teams",
            "previousResolutionFailed": True
        }

        # Verify prompt construction includes alternative instructions
        gen_res = gen_service.generate_resolution(context)
        self.assertTrue(gen_res["success"])

        # Check argument passed to generate_content
        call_args = mock_client.models.generate_content.call_args[1]["contents"]
        self.assertIn("NOTE: A previously attempted resolution ('Restart Microsoft Teams') FAILED", call_args)
        self.assertIn("Provide an ALTERNATIVE troubleshooting approach.", call_args)

        resolution_service = ResolutionService(generation_service=gen_service, risk_service=self.risk_service)
        res = resolution_service.resolve(context)

        self.assertEqual(res["ticketId"], 1048)
        self.assertEqual(res["riskLevel"], "MEDIUM")
        self.assertFalse(res["automationAllowed"])
        self.assertTrue(res["requiresApproval"])
        self.assertEqual(res["decision"], "REQUIRES_APPROVAL")


if __name__ == "__main__":
    unittest.main()
