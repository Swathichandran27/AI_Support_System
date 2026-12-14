# class RiskAssessmentService:
#     """
#     Resolution Agent Step 2: Deterministic Risk & Safety Assessment Service.
#     Evaluates safety properties of proposed actions (property-based evaluation, not action-name matching).
#     """

#     def assess_risk(self, action_context: dict) -> dict:
#         action_name = action_context.get("action", "UNKNOWN_ACTION")

#         reversible = action_context.get("reversible")
#         requires_admin = action_context.get("requiresAdmin")
#         affects_config = action_context.get("affectsSystemConfiguration") 
#         affects_user_data = action_context.get("affectsUserData")
#         affects_multi_users = action_context.get("affectsMultipleUsers")
#         service_impact = action_context.get("serviceImpact")

#         print(f"[RiskAssessment] Evaluating action: {action_name}")
#         print(f"[RiskAssessment] Properties: reversible={reversible}, admin={requires_admin}, "
#               f"config={affects_config}, userData={affects_user_data}, multiUser={affects_multi_users}, "
#               f"impact={service_impact}")

#         # 1. UNKNOWN / INSUFFICIENT INFORMATION (Fail-safe check)
#         # If any essential safety property is None or serviceImpact is UNKNOWN/missing
#         essential_props = [reversible, requires_admin, affects_config, affects_user_data, affects_multi_users]
#         if any(p is None for p in essential_props) or service_impact is None or str(service_impact).upper() == "UNKNOWN":
#             risk_level = "UNKNOWN"
#             automation_allowed = False
#             requires_approval = True
#             reason = "Insufficient safety information to approve automatic execution."
#             print(f"[RiskAssessment] Result: UNKNOWN (Insufficient information)")
#             return {
#                 "action": action_name,
#                 "riskLevel": risk_level,
#                 "automationAllowed": automation_allowed,
#                 "requiresApproval": requires_approval,
#                 "reason": reason
#             }

#         impact_upper = str(service_impact).upper()

#         # 2. HIGH RISK EVALUATION
#         # Action has dangerous properties such as system config changes, high service impact, multi-user impact,
#         # or non-reversible destructive data/admin ops.
#         if (
#             affects_config is True
#             or affects_multi_users is True
#             or impact_upper == "HIGH"
#             or (affects_user_data is True and reversible is False)
#             or (requires_admin is True and reversible is False)
#         ):
#             risk_level = "HIGH"
#             automation_allowed = False
#             requires_approval = False
#             reason = "The action modifies system configuration and may have significant system impact."
#             print(f"[RiskAssessment] Result: HIGH risk")
#             return {
#                 "action": action_name,
#                 "riskLevel": risk_level,
#                 "automationAllowed": automation_allowed,
#                 "requiresApproval": requires_approval,
#                 "reason": reason
#             }

#         # 3. MEDIUM RISK EVALUATION
#         # Action may be safe but requires additional validation or approval (e.g. requires admin, medium service impact)
#         if (
#             requires_admin is True
#             or impact_upper == "MEDIUM"
#             or affects_user_data is True
#         ):
#             risk_level = "MEDIUM"
#             automation_allowed = False
#             requires_approval = True
#             reason = "The action may affect service availability and requires additional validation."
#             print(f"[RiskAssessment] Result: MEDIUM risk")
#             return {
#                 "action": action_name,
#                 "riskLevel": risk_level,
#                 "automationAllowed": automation_allowed,
#                 "requiresApproval": requires_approval,
#                 "reason": reason
#             }

#         # 4. LOW RISK EVALUATION
#         # Action is clearly safe based on all properties
#         if (
#             reversible is True
#             and requires_admin is False
#             and affects_config is False
#             and affects_user_data is False
#             and affects_multi_users is False
#             and impact_upper == "LOW"
#         ):
#             risk_level = "LOW"
#             automation_allowed = True
#             requires_approval = False
#             reason = "The action is reversible, does not require administrator privileges, does not modify system configuration or user data, and has low service impact."
#             print(f"[RiskAssessment] Result: LOW risk")
#             return {
#                 "action": action_name,
#                 "riskLevel": risk_level,
#                 "automationAllowed": automation_allowed,
#                 "requiresApproval": requires_approval,
#                 "reason": reason
#             }

#         # Default fallback (Fail-safe)
#         return {
#             "action": action_name,
#             "riskLevel": "UNKNOWN",
#             "automationAllowed": False,
#             "requiresApproval": True,
#             "reason": "Insufficient safety information to approve automatic execution."
#         }



from services.tool_registry import ToolRegistry


class RiskAssessmentService:
    """
    PHASE II - Deterministic Risk and Safety Assessment.

    Evaluates action safety and checks the authorized
    tool registry before allowing automation.
    """

    def assess_risk(self, action_context: dict) -> dict:

        action_name = ToolRegistry.normalize_action(
            action_context.get("action")
        )

        registered_tool = ToolRegistry.get_tool(action_name)

        supported = registered_tool is not None

        # PHASE II:
        # Registered actions use trusted registry properties.
        # Unregistered actions retain property-based assessment
        # but cannot be automatically executed.

        safety_context = (
            registered_tool if supported else action_context
        )

        reversible = safety_context.get("reversible")
        requires_admin = safety_context.get("requiresAdmin")
        affects_config = safety_context.get(
            "affectsSystemConfiguration"
        )
        affects_user_data = safety_context.get(
            "affectsUserData"
        )
        affects_multi_users = safety_context.get(
            "affectsMultipleUsers"
        )

        service_impact = safety_context.get("serviceImpact")

        impact_upper = (
            str(service_impact).strip().upper()
            if service_impact is not None
            else "UNKNOWN"
        )

        print(f"[RiskAssessment] Evaluating: {action_name}")
        print(f"[RiskAssessment] Registered tool: {supported}")

        essential_props = [
            reversible,
            requires_admin,
            affects_config,
            affects_user_data,
            affects_multi_users
        ]

        # STEP 1: Unknown or invalid safety information.

        if (
            any(type(p) is not bool for p in essential_props)
            or impact_upper not in {"LOW", "MEDIUM", "HIGH"}
        ):
            return self._build_result(
                action_name,
                "UNKNOWN",
                False,
                True,
                "Insufficient or invalid safety information.",
                supported
            )

        # STEP 2: High-risk evaluation.

        if (
            affects_config is True
            or affects_multi_users is True
            or impact_upper == "HIGH"
            or (
                affects_user_data is True
                and reversible is False
            )
            or (
                requires_admin is True
                and reversible is False
            )
        ):
            return self._build_result(
                action_name,
                "HIGH",
                False,
                False,
                "The action may cause significant system impact. "
                "Human review is required.",
                supported
            )

        # STEP 3: Medium-risk evaluation.

        if (
            requires_admin is True
            or impact_upper == "MEDIUM"
            or affects_user_data is True
        ):
            return self._build_result(
                action_name,
                "MEDIUM",
                False,
                True,
                "The action requires additional authorization "
                "or may affect service availability.",
                supported
            )

        # STEP 4: Low-risk evaluation.

        if (
            reversible is True
            and requires_admin is False
            and affects_config is False
            and affects_user_data is False
            and affects_multi_users is False
            and impact_upper == "LOW"
        ):

            # PHASE II:
            # Low risk alone is insufficient for automation.

            if not supported:
                return self._build_result(
                    action_name,
                    "LOW",
                    False,
                    True,
                    "The action is not registered as an "
                    "authorized executable tool.",
                    False
                )

            if not ToolRegistry.is_execution_enabled(
                action_name
            ):
                return self._build_result(
                    action_name,
                    "LOW",
                    False,
                    True,
                    "The action is registered, but its "
                    "execution engine is not enabled.",
                    True
                )

            # Consent must be validated by the future
            # execution layer, not by LLM-generated properties.

            return self._build_result(
                action_name,
                "LOW",
                True,
                False,
                "The action is a supported low-risk "
                "automation candidate. Device authorization "
                "and consent must be verified before execution.",
                True
            )

        # STEP 5: Fail-safe default.

        return self._build_result(
            action_name,
            "UNKNOWN",
            False,
            True,
            "Insufficient safety information to allow automation.",
            supported
        )

    def _build_result(
        self,
        action,
        risk_level,
        automation_allowed,
        requires_approval,
        reason,
        supported
    ):

        result = {
            "action": action,
            "riskLevel": risk_level,
            "automationAllowed": automation_allowed,
            "requiresApproval": requires_approval,
            "reason": reason,
            "toolSupported": supported,
            "executionEnabled": (
                ToolRegistry.is_execution_enabled(action)
            )
        }

        print(f"[RiskAssessment] Risk: {risk_level}")
        print(
            "[RiskAssessment] Automation allowed: "
            f"{automation_allowed}"
        )
        print(f"[RiskAssessment] Reason: {reason}")

        return result
