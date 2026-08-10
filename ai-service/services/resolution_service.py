from services.risk_assessment_service import RiskAssessmentService
from services.resolution_generation_service import ResolutionGenerationService


class ResolutionService:
    """
    Unified Resolution Agent Service.
    Coordinates Step 1 (Path Decision), Step 3 (LLM Candidate Generation),
    and Step 2 (Risk Assessment) into a single resolution workflow.
    """

    def __init__(self, generation_service=None, risk_service=None):
        self.risk_assessment_service = risk_service if risk_service else RiskAssessmentService()
        self.resolution_generation_service = generation_service if generation_service else ResolutionGenerationService()

    def resolve(self, context: dict) -> dict:
        ticket_id = context.get("ticketId")
        kb_found = bool(context.get("knowledgeSolutionFound", False))
        kb_relevant = bool(context.get("knowledgeSolutionRelevant", False))
        prev_failed = bool(context.get("previousResolutionFailed", False))

        print(f"[ResolutionAgent]\nReceived ticket: {ticket_id}")
        print(f"[ResolutionAgent]\nKnowledge solution found: {str(kb_found).lower()}")
        print(f"[ResolutionAgent]\nPrevious resolution failed: {str(prev_failed).lower()}")

        # CASE 2 (KB Match): Relevant KB solution exists and previous solution has NOT failed.
        if kb_found and kb_relevant and not prev_failed:
            decision = "USE_KB_RESOLUTION"
            print(f"[ResolutionAgent]\nDecision: {decision}")
            kb_text = context.get("previousResolution") or "Refer to the matched verified Knowledge Base article for instructions."
            return {
                "ticketId": ticket_id,
                "decision": decision,
                "riskLevel": "LOW",
                "suggestedResolution": {
                    "action": "VERIFIED_KB_SOLUTION",
                    "steps": [kb_text],
                    "explanation": "A relevant verified knowledge-base solution is available."
                },
                "automationAllowed": False,
                "automationAction": None,
                "requiresApproval": False,
                "status": "KB_RESOLUTION_AVAILABLE",
                "reason": "A relevant verified knowledge-base solution is available."
            }

        # Determine base Step 1 path for new or alternative resolution
        base_decision = "REQUIRES_ALTERNATIVE_RESOLUTION" if prev_failed else "REQUIRES_NEW_RESOLUTION"
        print(f"[ResolutionAgent]\nBase Path: {base_decision}")

        # STEP 3: Generate candidate resolution via LLM
        gen_res = self.resolution_generation_service.generate_resolution(context)

        if not gen_res.get("success", False):
            # Safe Fallback when LLM generation fails or API is unavailable
            print(f"[ResolutionAgent]\nDecision: {base_decision}")
            base_reason = (
                "The previously provided knowledge-base solution did not resolve the issue."
                if prev_failed else
                "No relevant verified knowledge-base solution is available."
            )
            return {
                "ticketId": ticket_id,
                "decision": base_decision,
                "riskLevel": "UNKNOWN",
                "automationAllowed": False,
                "automationAction": None,
                "requiresApproval": True,
                "status": "RESOLUTION_REQUIRED",
                "reason": base_reason,
                "error": gen_res.get("error")
            }

        # STEP 2: Assess risk using deterministic RiskAssessmentService
        risk_res = self.risk_assessment_service.assess_risk(gen_res)

        risk_level = risk_res.get("riskLevel", "UNKNOWN")
        auto_allowed = risk_res.get("automationAllowed", False)
        req_approval = risk_res.get("requiresApproval", False)

        if auto_allowed:
            final_decision = "AUTOMATE"
            status = "RESOLUTION_READY"
            auto_action = gen_res.get("action")
        elif risk_level == "HIGH":
            final_decision = "HUMAN_REVIEW_REQUIRED"
            status = "HUMAN_REVIEW_REQUIRED"
            auto_action = None
            req_approval = False
        else: # MEDIUM or UNKNOWN
            final_decision = "REQUIRES_APPROVAL"
            status = "APPROVAL_REQUIRED"
            auto_action = None
            req_approval = True

        print(f"[ResolutionAgent]\nCandidate Action: {gen_res.get('action')}")
        print(f"[ResolutionAgent]\nCalculated Risk Level: {risk_level}")
        print(f"[ResolutionAgent]\nFinal Decision: {final_decision}")

        return {
            "ticketId": ticket_id,
            "decision": final_decision,
            "riskLevel": risk_level,
            "suggestedResolution": {
                "action": gen_res.get("action"),
                "steps": gen_res.get("steps"),
                "explanation": gen_res.get("explanation")
            },
            "automationAllowed": auto_allowed,
            "automationAction": auto_action,
            "requiresApproval": req_approval,
            "status": status,
            "reason": risk_res.get("reason", "Candidate resolution generated and risk assessed.")
        }
