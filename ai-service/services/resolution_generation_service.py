import os
import json
from dotenv import load_dotenv

load_dotenv()


class ResolutionGenerationService:
    """
    Resolution Agent Step 3: LLM-based Candidate Resolution Generation.
    Uses Groq LLM to suggest candidate troubleshooting steps and safety factors.
    """

    def __init__(self):
        self.api_key = os.getenv("GROQ_API_KEY", "")
        self.client = None

        if self.api_key:
            try:
                from groq import Groq
                self.client = Groq(api_key=self.api_key, timeout=30.0)
            except Exception as e:
                print(f"[ResolutionGenerationService] Could not initialize Groq client: {e}")

    def generate_resolution(self, context: dict) -> dict:
        """
        Generates a candidate IT support resolution and its safety properties using Groq LLM.
        Returns a dict containing:
          - success (bool)
          - action (str)
          - steps (list of str)
          - reversible (bool/None)
          - requiresAdmin (bool/None)
          - affectsSystemConfiguration (bool/None)
          - affectsUserData (bool/None)
          - affectsMultipleUsers (bool/None)
          - serviceImpact ("LOW", "MEDIUM", "HIGH", "UNKNOWN")
          - explanation (str)
          - error (str, optional)
        """
        if not self.client:
            print("[ResolutionGenerationService] Groq client unavailable. Using fallback candidate generator.")
            return self._get_demo_fallback_resolution(context)

        title = context.get("title") or context.get("issue", "")
        description = context.get("description") or context.get("issue", "")
        category = context.get("category", "SOFTWARE")
        subcategory = context.get("subcategory", "")
        priority = context.get("priority", "MEDIUM")
        prev_failed = context.get("previousResolutionFailed", False)
        prev_resolution = context.get("previousResolution")

        alternative_instruction = ""
        if prev_failed and prev_resolution:
            alternative_instruction = (
                f"\nNOTE: A previously attempted resolution ('{prev_resolution}') FAILED to resolve this issue. "
                f"Do NOT suggest the same resolution. Provide an ALTERNATIVE troubleshooting approach."
            )

        prompt = f"""
You are an IT Support Resolution Generator.
Analyze the following IT support ticket details and generate a candidate troubleshooting resolution with its safety factors.

Ticket Title: {title}
Ticket Description: {description}
Category: {category}
Subcategory: {subcategory}
Priority: {priority}{alternative_instruction}

Respond ONLY in valid JSON format matching this exact schema:
{{
    "action": "SHORT_ACTION_IDENTIFIER_IN_UPPERCASE",
    "steps": [
        "Step 1 instructions",
        "Step 2 instructions"
    ],
    "reversible": true_or_false_or_null,
    "requiresAdmin": true_or_false_or_null,
    "affectsSystemConfiguration": true_or_false_or_null,
    "affectsUserData": true_or_false_or_null,
    "affectsMultipleUsers": true_or_false_or_null,
    "serviceImpact": "LOW" | "MEDIUM" | "HIGH" | "UNKNOWN",
    "explanation": "Brief reasoning for the safety properties"
}}

IMPORTANT SAFETY RULES:
1. If you cannot confidently determine a boolean safety property, use null instead of guessing.
2. serviceImpact MUST be strictly one of: "LOW", "MEDIUM", "HIGH", or "UNKNOWN".
3. Return ONLY raw JSON. Do not include markdown code block formatting.
"""

        try:
            chat_completion = self.client.chat.completions.create(
                messages=[
                    {
                        "role": "user",
                        "content": prompt,
                    }
                ],
                model="openai/gpt-oss-20b",
            )
            raw_text = chat_completion.choices[0].message.content.strip() if chat_completion and chat_completion.choices else ""
            parsed = self._parse_json_response(raw_text)
            if not parsed:
                return self._get_demo_fallback_resolution(context)

            return self._format_success_response(parsed)

        except Exception as e:
            print(f"[ResolutionGenerationService] Exception during Groq generation: {e}. Falling back to demo candidate generator.")
            return self._get_demo_fallback_resolution(context)

    def _get_demo_fallback_resolution(self, context: dict) -> dict:
        text = (str(context.get("title", "")) + " " + str(context.get("issue", "")) + " " + str(context.get("description", ""))).lower()
        category = (str(context.get("category", ""))).lower()

        if "vpn" in text or "vpn" in category or "cisco" in text:
            return {
                "success": True,
                "action": "RESET_VPN_ADAPTER",
                "steps": [
                    "Disconnect existing VPN connection session.",
                    "Restart the virtual VPN network adapter.",
                    "Re-authenticate and reconnect to the corporate VPN gateway."
                ],
                "reversible": True,
                "requiresAdmin": True,
                "affectsSystemConfiguration": False,
                "affectsUserData": False,
                "affectsMultipleUsers": False,
                "serviceImpact": "MEDIUM",
                "explanation": "Resetting the VPN network adapter requires elevated privileges and affects active tunnel sessions."
            }
        elif "teams" in text or "freeze" in text or "screen" in text:
            return {
                "success": True,
                "action": "CLEAR_TEAMS_CACHE",
                "steps": [
                    "Close Microsoft Teams completely from system tray.",
                    "Delete contents of %appdata%\\Microsoft\\Teams cache.",
                    "Relaunch Microsoft Teams and verify screen sharing."
                ],
                "reversible": True,
                "requiresAdmin": False,
                "affectsSystemConfiguration": False,
                "affectsUserData": False,
                "affectsMultipleUsers": False,
                "serviceImpact": "LOW",
                "explanation": "Clearing local Teams cache is safe, reversible, and does not require admin privileges."
            }
        elif "print" in text or "paper" in text or "hardware" in category or "spooler" in text:
            return {
                "success": True,
                "action": "RESTART_PRINTER_SPOOLER",
                "steps": [
                    "Open Windows Services console (services.msc).",
                    "Locate 'Print Spooler' service.",
                    "Click 'Restart' and clear queued print jobs."
                ],
                "reversible": True,
                "requiresAdmin": True,
                "affectsSystemConfiguration": False,
                "affectsUserData": False,
                "affectsMultipleUsers": False,
                "serviceImpact": "MEDIUM",
                "explanation": "Restarting Print Spooler requires administrator privileges."
            }
        elif "registry" in text or "regedit" in text or "group policy" in text or "hklm" in text:
            return {
                "success": True,
                "action": "MODIFY_WINDOWS_REGISTRY",
                "steps": [
                    "Backup Windows Registry.",
                    "Navigate to target HKLM policy subkey.",
                    "Update registry DWORD value."
                ],
                "reversible": False,
                "requiresAdmin": True,
                "affectsSystemConfiguration": True,
                "affectsUserData": False,
                "affectsMultipleUsers": False,
                "serviceImpact": "HIGH",
                "explanation": "Modifying Windows registry alters core system configuration."
            }
        else:
            return {
                "success": True,
                "action": "GENERAL_TROUBLESHOOTING",
                "steps": [
                    "Verify application configurations and network connection.",
                    "Restart affected application.",
                    "If issue persists, contact IT support engineer."
                ],
                "reversible": True,
                "requiresAdmin": False,
                "affectsSystemConfiguration": False,
                "affectsUserData": False,
                "affectsMultipleUsers": False,
                "serviceImpact": "LOW",
                "explanation": "General application troubleshooting guide."
            }

    def _parse_json_response(self, text: str) -> dict:
        if not text:
            return None
        clean_text = text.strip()
        if clean_text.startswith("```"):
            lines = clean_text.splitlines()
            if lines[0].startswith("```"):
                lines = lines[1:]
            if lines and lines[-1].startswith("```"):
                lines = lines[:-1]
            clean_text = "\n".join(lines).strip()

        try:
            return json.loads(clean_text)
        except Exception:
            return None

    def _format_success_response(self, data: dict) -> dict:
        valid_impacts = {"LOW", "MEDIUM", "HIGH", "UNKNOWN"}

        impact = str(data.get("serviceImpact", "UNKNOWN")).upper()
        if impact not in valid_impacts:
            impact = "UNKNOWN"

        return {
            "success": True,
            "action": str(data.get("action", "UNKNOWN_ACTION")),
            "steps": data.get("steps") if isinstance(data.get("steps"), list) else [],
            "reversible": data.get("reversible") if isinstance(data.get("reversible"), bool) else None,
            "requiresAdmin": data.get("requiresAdmin") if isinstance(data.get("requiresAdmin"), bool) else None,
            "affectsSystemConfiguration": data.get("affectsSystemConfiguration") if isinstance(data.get("affectsSystemConfiguration"), bool) else None,
            "affectsUserData": data.get("affectsUserData") if isinstance(data.get("affectsUserData"), bool) else None,
            "affectsMultipleUsers": data.get("affectsMultipleUsers") if isinstance(data.get("affectsMultipleUsers"), bool) else None,
            "serviceImpact": impact,
            "explanation": data.get("explanation", "")
        }

    def _build_failure_response(self, error_msg: str) -> dict:
        return {
            "success": False,
            "action": None,
            "steps": [],
            "reversible": None,
            "requiresAdmin": None,
            "affectsSystemConfiguration": None,
            "affectsUserData": None,
            "affectsMultipleUsers": None,
            "serviceImpact": "UNKNOWN",
            "error": error_msg
        }
