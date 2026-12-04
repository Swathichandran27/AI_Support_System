class RiskAssessmentService:
    """
    Resolution Agent Step 2: Deterministic Risk & Safety Assessment Service.
    Evaluates safety properties of proposed actions (property-based evaluation, not action-name matching).
    """

    def assess_risk(self, action_context: dict) -> dict:
        action_name = action_context.get("action", "UNKNOWN_ACTION")

        reversible = action_context.get("reversible")
        requires_admin = action_context.get("requiresAdmin")
        affects_config = action_context.get("affectsSystemConfiguration") 
        affects_user_data = action_context.get("affectsUserData")
        affects_multi_users = action_context.get("affectsMultipleUsers")
        service_impact = action_context.get("serviceImpact")

        print(f"[RiskAssessment] Evaluating action: {action_name}")
        print(f"[RiskAssessment] Properties: reversible={reversible}, admin={requires_admin}, "
              f"config={affects_config}, userData={affects_user_data}, multiUser={affects_multi_users}, "
              f"impact={service_impact}")

        # 1. UNKNOWN / INSUFFICIENT INFORMATION (Fail-safe check)
        # If any essential safety property is None or serviceImpact is UNKNOWN/missing
        essential_props = [reversible, requires_admin, affects_config, affects_user_data, affects_multi_users]
        if any(p is None for p in essential_props) or service_impact is None or str(service_impact).upper() == "UNKNOWN":
            risk_level = "UNKNOWN"
            automation_allowed = False
            requires_approval = True
            reason = "Insufficient safety information to approve automatic execution."
            print(f"[RiskAssessment] Result: UNKNOWN (Insufficient information)")
            return {
                "action": action_name,
                "riskLevel": risk_level,
                "automationAllowed": automation_allowed,
                "requiresApproval": requires_approval,
                "reason": reason
            }

        impact_upper = str(service_impact).upper()

        # 2. HIGH RISK EVALUATION
        # Action has dangerous properties such as system config changes, high service impact, multi-user impact,
        # or non-reversible destructive data/admin ops.
        if (
            affects_config is True
            or affects_multi_users is True
            or impact_upper == "HIGH"
            or (affects_user_data is True and reversible is False)
            or (requires_admin is True and reversible is False)
        ):
            risk_level = "HIGH"
            automation_allowed = False
            requires_approval = False
            reason = "The action modifies system configuration and may have significant system impact."
            print(f"[RiskAssessment] Result: HIGH risk")
            return {
                "action": action_name,
                "riskLevel": risk_level,
                "automationAllowed": automation_allowed,
                "requiresApproval": requires_approval,
                "reason": reason
            }

        # 3. MEDIUM RISK EVALUATION
        # Action may be safe but requires additional validation or approval (e.g. requires admin, medium service impact)
        if (
            requires_admin is True
            or impact_upper == "MEDIUM"
            or affects_user_data is True
        ):
            risk_level = "MEDIUM"
            automation_allowed = False
            requires_approval = True
            reason = "The action may affect service availability and requires additional validation."
            print(f"[RiskAssessment] Result: MEDIUM risk")
            return {
                "action": action_name,
                "riskLevel": risk_level,
                "automationAllowed": automation_allowed,
                "requiresApproval": requires_approval,
                "reason": reason
            }

        # 4. LOW RISK EVALUATION
        # Action is clearly safe based on all properties
        if (
            reversible is True
            and requires_admin is False
            and affects_config is False
            and affects_user_data is False
            and affects_multi_users is False
            and impact_upper == "LOW"
        ):
            risk_level = "LOW"
            automation_allowed = True
            requires_approval = False
            reason = "The action is reversible, does not require administrator privileges, does not modify system configuration or user data, and has low service impact."
            print(f"[RiskAssessment] Result: LOW risk")
            return {
                "action": action_name,
                "riskLevel": risk_level,
                "automationAllowed": automation_allowed,
                "requiresApproval": requires_approval,
                "reason": reason
            }

        # Default fallback (Fail-safe)
        return {
            "action": action_name,
            "riskLevel": "UNKNOWN",
            "automationAllowed": False,
            "requiresApproval": True,
            "reason": "Insufficient safety information to approve automatic execution."
        }
