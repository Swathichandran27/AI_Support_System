
import os
import re
import shutil
import platform
import socket
import subprocess
import ctypes
import time
from datetime import datetime, timezone


class ActionExecutor:

    # Local safety policy
    ACTION_POLICIES = {
        "CHECK_DISK_SPACE": {
            "description": "Inspect available disk storage.",
            "type": "DIAGNOSTIC",
            "riskLevel": "LOW",
            "requiresAdmin": False
        },
        "CHECK_NETWORK": {
            "description": "Check local networking, DNS and connectivity.",
            "type": "DIAGNOSTIC",
            "riskLevel": "LOW",
            "requiresAdmin": False
        },
        "CHECK_PRINT_SPOOLER": {
            "description": "Inspect Windows Print Spooler service.",
            "type": "DIAGNOSTIC",
            "riskLevel": "LOW",
            "requiresAdmin": False
        },
        "FLUSH_DNS_CACHE": {
            "description": "Clear the Windows DNS resolver cache.",
            "type": "REMEDIATION",
            "riskLevel": "MEDIUM",
            "requiresAdmin": True
        },
        "RESTART_PRINT_SPOOLER": {
            "description": "Restart the Windows Print Spooler service.",
            "type": "REMEDIATION",
            "riskLevel": "MEDIUM",
            "requiresAdmin": True
        }
    }

    # Fixed connectivity test destinations
    DNS_TEST_HOST = "example.com"
    CONNECTIVITY_HOST = "1.1.1.1"
    CONNECTIVITY_PORT = 443

    def __init__(self):

        self.supported_actions = {
            "CHECK_DISK_SPACE": self.check_disk_space,
            "CHECK_NETWORK": self.check_network,
            "CHECK_PRINT_SPOOLER": self.check_print_spooler,
            "FLUSH_DNS_CACHE": self.flush_dns_cache,
            "RESTART_PRINT_SPOOLER": self.restart_print_spooler
        }

    def get_action_policy(self, action):

        action = str(action).strip().upper()

        policy = self.ACTION_POLICIES.get(action)

        return dict(policy) if policy else None

    def is_admin(self):

        if platform.system() != "Windows":
            return False

        try:
            return bool(ctypes.windll.shell32.IsUserAnAdmin())

        except Exception:
            return False

    def build_result(
        self,
        action,
        success,
        status,
        message,
        details=None
    ):

        policy = self.ACTION_POLICIES.get(action, {})

        result = {
            "success": success,
            "action": action,
            "executionStatus": status,
            "actionType": policy.get("type"),
            "riskLevel": policy.get("riskLevel"),
            "deviceName": socket.gethostname(),
            "timestamp": datetime.now(
                timezone.utc
            ).isoformat(),
            "issueResolved": False,
            "message": message
        }

        if details is not None:
            result["details"] = details

        return result

    def execute(
        self,
        action,
        user_consent=False,
        remediation_approved=False
    ):

        action = str(action).strip().upper()

        # 1. Reject unsupported actions
        if action not in self.supported_actions:

            return self.build_result(
                action,
                False,
                "REJECTED",
                "Action is not supported by this endpoint."
            )

        # 2. Require explicit user consent
        if user_consent is not True:

            return self.build_result(
                action,
                False,
                "CONSENT_DENIED",
                "User did not authorize the action."
            )

        # 3. Validate operating system
        if platform.system() != "Windows":

            return self.build_result(
                action,
                False,
                "REJECTED",
                "This endpoint currently supports Windows only."
            )

        policy = self.ACTION_POLICIES[action]

        # 4. Require additional remediation confirmation
        if (
            policy["type"] == "REMEDIATION"
            and remediation_approved is not True
        ):

            return self.build_result(
                action,
                False,
                "APPROVAL_REQUIRED",
                "Additional remediation confirmation is required."
            )

        # 5. Validate administrator privileges
        if policy["requiresAdmin"] and not self.is_admin():

            return self.build_result(
                action,
                False,
                "ADMIN_REQUIRED",
                "Administrator privileges are required."
            )

        # 6. Execute predefined tool
        try:

            return self.supported_actions[action]()

        except subprocess.TimeoutExpired:

            return self.build_result(
                action,
                False,
                "TIMEOUT",
                "The operation exceeded its execution time limit."
            )

        except Exception as exc:

            return self.build_result(
                action,
                False,
                "FAILED",
                str(exc)
            )

    # -----------------------------------------------
    # INTERNAL COMMAND EXECUTION
    # -----------------------------------------------

    def _run_windows_command(
        self,
        executable,
        arguments,
        timeout=30
    ):

        # Only internal, predefined calls use this helper.
        # No command strings are accepted from the LLM.

        system_root = os.environ.get(
            "SystemRoot",
            r"C:\Windows"
        )

        executable_path = os.path.join(
            system_root,
            "System32",
            executable
        )

        return subprocess.run(
            [executable_path] + arguments,
            capture_output=True,
            text=True,
            errors="replace",
            timeout=timeout,
            shell=False
        )

    # -----------------------------------------------
    # TOOL 1: CHECK DISK SPACE
    # -----------------------------------------------

    def check_disk_space(self):

        drive = os.environ.get("SystemDrive", "C:") + "\\"

        total, used, free = shutil.disk_usage(drive)

        gib = 1024 ** 3

        free_percentage = round(
            (free / total) * 100,
            2
        )

        storage_status = (
            "LOW_DISK_SPACE"
            if free_percentage < 10
            else "NORMAL"
        )

        details = {
            "drive": drive,
            "totalSpaceGiB": round(total / gib, 2),
            "usedSpaceGiB": round(used / gib, 2),
            "freeSpaceGiB": round(free / gib, 2),
            "freePercentage": free_percentage,
            "storageStatus": storage_status,
            "thresholdPercentage": 10
        }

        return self.build_result(
            "CHECK_DISK_SPACE",
            True,
            "COMPLETED",
            "Disk space diagnostic completed successfully.",
            details
        )

    # -----------------------------------------------
    # TOOL 2: CHECK NETWORK
    # -----------------------------------------------

    def _network_snapshot(self):

        details = {
            "dnsTestHost": self.DNS_TEST_HOST,
            "dnsResolutionSuccessful": False,
            "resolvedAddresses": [],
            "connectivityTestHost": self.CONNECTIVITY_HOST,
            "connectivityTestPort": self.CONNECTIVITY_PORT,
            "tcpConnectivitySuccessful": False
        }

        # Local network configuration
        configuration = self._run_windows_command(
            "ipconfig.exe",
            [],
            timeout=15
        )

        details["localConfigurationAvailable"] = (
            configuration.returncode == 0
        )

        # DNS resolution test using Windows resolver
        try:

            dns_result = self._run_windows_command(
                "ping.exe",
                ["-4", "-n", "1", "-w", "2000",
                 self.DNS_TEST_HOST],
                timeout=15
            )

            # DNS resolution can succeed even when ICMP fails.
            match = re.search(
                r"\[(\d{1,3}(?:\.\d{1,3}){3})\]",
                dns_result.stdout
            )

            if match:

                details["dnsResolutionSuccessful"] = True
                details["resolvedAddresses"] = [
                    match.group(1)
                ]

            details["icmpReachable"] = (
                dns_result.returncode == 0
            )

        except subprocess.TimeoutExpired:

            details["dnsTestTimedOut"] = True

        # Independent TCP connectivity test
        start = time.monotonic()

        try:

            with socket.create_connection(
                (
                    self.CONNECTIVITY_HOST,
                    self.CONNECTIVITY_PORT
                ),
                timeout=5
            ):

                details["tcpConnectivitySuccessful"] = True

                details["tcpConnectionTimeMs"] = round(
                    (time.monotonic() - start) * 1000,
                    2
                )

        except OSError:

            details["tcpConnectivitySuccessful"] = False

        dns_ok = details["dnsResolutionSuccessful"]
        tcp_ok = details["tcpConnectivitySuccessful"]

        if dns_ok and tcp_ok:

            details["networkStatus"] = "CHECKS_PASSED"

        elif not dns_ok and tcp_ok:

            details["networkStatus"] = "POSSIBLE_DNS_ISSUE"

        elif dns_ok and not tcp_ok:

            details["networkStatus"] = "TCP_CHECK_FAILED"

        else:

            details["networkStatus"] = "CONNECTIVITY_CHECKS_FAILED"

        return details

    def check_network(self):

        details = self._network_snapshot()

        return self.build_result(
            "CHECK_NETWORK",
            True,
            "COMPLETED",
            "Network diagnostic completed.",
            details
        )

    # -----------------------------------------------
    # TOOL 3: CHECK PRINT SPOOLER
    # -----------------------------------------------

    def _get_spooler_status(self):

        result = self._run_windows_command(
            "sc.exe",
            ["query", "Spooler"],
            timeout=15
        )

        if result.returncode != 0:

            return {
                "querySuccessful": False,
                "serviceStatus": "UNKNOWN",
                "returnCode": result.returncode
            }

        # Windows Service Control Manager state codes
        states = {
            1: "STOPPED",
            2: "START_PENDING",
            3: "STOP_PENDING",
            4: "RUNNING",
            5: "CONTINUE_PENDING",
            6: "PAUSE_PENDING",
            7: "PAUSED"
        }

        match = re.search(
            r"STATE\s*:\s*(\d+)",
            result.stdout,
            re.IGNORECASE
        )

        state_code = int(match.group(1)) if match else None

        return {
            "querySuccessful": state_code is not None,
            "serviceName": "Spooler",
            "serviceStatus": states.get(
                state_code,
                "UNKNOWN"
            ),
            "stateCode": state_code
        }

    def check_print_spooler(self):

        details = self._get_spooler_status()

        success = details["querySuccessful"]

        return self.build_result(
            "CHECK_PRINT_SPOOLER",
            success,
            "COMPLETED" if success else "FAILED",
            (
                "Print Spooler diagnostic completed."
                if success
                else "Unable to determine Print Spooler status."
            ),
            details
        )

    # -----------------------------------------------
    # TOOL 4: FLUSH DNS CACHE
    # -----------------------------------------------

    def flush_dns_cache(self):

        # Capture diagnostic evidence before remediation
        before = self._network_snapshot()

        # Execute fixed Windows remediation command
        result = self._run_windows_command(
            "ipconfig.exe",
            ["/flushdns"],
            timeout=30
        )

        command_success = result.returncode == 0

        # Capture diagnostic evidence after remediation
        after = self._network_snapshot()

        dns_recovered = (
            not before["dnsResolutionSuccessful"]
            and after["dnsResolutionSuccessful"]
        )

        details = {
            "before": before,
            "after": after,
            "commandSuccessful": command_success,
            "commandReturnCode": result.returncode,
            "commandOutput": result.stdout.strip(),
            "dnsRecoveryObserved": dns_recovered,
            "verificationStatus": (
                "RECOVERY_OBSERVED"
                if command_success and dns_recovered
                else "NO_RECOVERY_CONFIRMED"
            ),
            "userConfirmationRequired": True
        }

        return self.build_result(
            "FLUSH_DNS_CACHE",
            command_success,
            "COMPLETED" if command_success else "FAILED",
            (
                "DNS cache flush completed. Issue recovery must be verified."
                if command_success
                else "DNS cache flush failed."
            ),
            details
        )

    # -----------------------------------------------
    # TOOL 5: RESTART PRINT SPOOLER
    # -----------------------------------------------

    def _wait_for_spooler_state(
        self,
        expected_state,
        timeout=20
    ):

        deadline = time.monotonic() + timeout

        while time.monotonic() < deadline:

            status = self._get_spooler_status()

            if not status["querySuccessful"]:
                return False

            if status["serviceStatus"] == expected_state:
                return True

            time.sleep(1)

        return False

    def restart_print_spooler(self):

        before = self._get_spooler_status()

        if not before["querySuccessful"]:

            return self.build_result(
                "RESTART_PRINT_SPOOLER",
                False,
                "FAILED",
                "Unable to determine initial service status.",
                {"before": before}
            )

        initial_state = before["serviceStatus"]

        # Avoid changing services in unexpected states
        if initial_state not in ("RUNNING", "STOPPED"):

            return self.build_result(
                "RESTART_PRINT_SPOOLER",
                False,
                "REJECTED",
                "Print Spooler is in an unexpected service state.",
                {"before": before}
            )

        # Stop the service only if it is running
        if initial_state == "RUNNING":

            stop_result = self._run_windows_command(
                "sc.exe",
                ["stop", "Spooler"],
                timeout=15
            )

            stopped = self._wait_for_spooler_state(
                "STOPPED"
            )

            if not stopped:

                return self.build_result(
                    "RESTART_PRINT_SPOOLER",
                    False,
                    "FAILED",
                    "Unable to confirm service stopped. Manual inspection required.",
                    {
                        "before": before,
                        "after": self._get_spooler_status(),
                        "stopReturnCode": stop_result.returncode
                    }
                )

        # Start the service
        try:

            start_result = self._run_windows_command(
                "sc.exe",
                ["start", "Spooler"],
                timeout=15
            )

            running = self._wait_for_spooler_state(
                "RUNNING"
            )

        except Exception:

            return self.build_result(
                "RESTART_PRINT_SPOOLER",
                False,
                "FAILED",
                "Service start could not be confirmed. Manual recovery may be required.",
                {
                    "before": before,
                    "after": self._get_spooler_status()
                }
            )

        after = self._get_spooler_status()

        verified = (
            running
            and after["querySuccessful"]
            and after["serviceStatus"] == "RUNNING"
        )

        details = {
            "before": before,
            "after": after,
            "startReturnCode": start_result.returncode,
            "serviceRunningVerified": verified,
            "verificationStatus": (
                "SERVICE_RUNNING_VERIFIED"
                if verified
                else "VERIFICATION_FAILED"
            ),
            "userConfirmationRequired": True
        }

        return self.build_result(
            "RESTART_PRINT_SPOOLER",
            verified,
            "COMPLETED" if verified else "FAILED",
            (
                "Print Spooler is running. Printing functionality must still be verified."
                if verified
                else "Print Spooler recovery failed. Manual intervention required."
            ),
            details
        )
