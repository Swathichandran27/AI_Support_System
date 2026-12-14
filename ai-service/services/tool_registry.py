
"""
PHASE II - Authorized Troubleshooting Tool Registry

Defines supported troubleshooting actions and their
trusted safety properties.

This registry does not execute commands.
"""


class ToolRegistry:

    TOOLS = {
        "FLUSH_DNS_CACHE": {
            "description": "Clear the local Windows DNS cache.",
            "platform": "WINDOWS",
            "reversible": True,
            "requiresAdmin": True,
            "affectsSystemConfiguration": False,
            "affectsUserData": False,
            "affectsMultipleUsers": False,
            "serviceImpact": "LOW",
            "requiresUserConsent": True,
            "executionEnabled": False
        },

        "CHECK_NETWORK": {
            "description": "Check local network connectivity.",
            "platform": "WINDOWS",
            "reversible": True,
            "requiresAdmin": False,
            "affectsSystemConfiguration": False,
            "affectsUserData": False,
            "affectsMultipleUsers": False,
            "serviceImpact": "LOW",
            "requiresUserConsent": True,
            "executionEnabled": False
        },

        "CHECK_DISK_SPACE": {
            "description": "Inspect available local disk space.",
            "platform": "WINDOWS",
            "reversible": True,
            "requiresAdmin": False,
            "affectsSystemConfiguration": False,
            "affectsUserData": False,
            "affectsMultipleUsers": False,
            "serviceImpact": "LOW",
            "requiresUserConsent": True,
            "executionEnabled": False
        },

        "CHECK_PRINT_SPOOLER": {
            "description": "Inspect Windows Print Spooler status.",
            "platform": "WINDOWS",
            "reversible": True,
            "requiresAdmin": False,
            "affectsSystemConfiguration": False,
            "affectsUserData": False,
            "affectsMultipleUsers": False,
            "serviceImpact": "LOW",
            "requiresUserConsent": True,
            "executionEnabled": False
        },

        "RESTART_PRINT_SPOOLER": {
            "description": "Restart the local Print Spooler service.",
            "platform": "WINDOWS",
            "reversible": True,
            "requiresAdmin": True,
            "affectsSystemConfiguration": False,
            "affectsUserData": False,
            "affectsMultipleUsers": False,
            "serviceImpact": "MEDIUM",
            "requiresUserConsent": True,
            "executionEnabled": False
        }
    }

    @classmethod
    def normalize_action(cls, action):
        if not isinstance(action, str):
            return "UNKNOWN_ACTION"

        return action.strip().upper().replace(" ", "_")

    @classmethod
    def is_supported(cls, action):
        action = cls.normalize_action(action)
        return action in cls.TOOLS

    @classmethod
    def get_tool(cls, action):
        action = cls.normalize_action(action)
        tool = cls.TOOLS.get(action)

        return tool.copy() if tool else None

    @classmethod
    def get_supported_actions(cls):
        return list(cls.TOOLS.keys())

    @classmethod
    def get_all_tools(cls):
        return {
            action: properties.copy()
            for action, properties in cls.TOOLS.items()
        }

    @classmethod
    def is_execution_enabled(cls, action):
        tool = cls.get_tool(action)

        return bool(
            tool and tool.get("executionEnabled") is True
        )
