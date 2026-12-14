import os
import json
import getpass
import platform

from api_client import EndpointApiClient, EndpointApiError
from action_executor import ActionExecutor


ALLOWED_DIAGNOSTICS = {
    "CHECK_DISK_SPACE",
    "CHECK_NETWORK",
    "CHECK_PRINT_SPOOLER"
}

ALLOWED_REMEDIATIONS = {
    "FLUSH_DNS_CACHE",
    "RESTART_PRINT_SPOOLER"
}


def display_json(data):

    print(json.dumps(data, indent=4))


def get_credentials():

    device_id = os.getenv("ENDPOINT_DEVICE_ID")
    device_token = os.getenv("ENDPOINT_DEVICE_TOKEN")

    if not device_id:

        device_id = input(
            "Enter registered device ID: "
        ).strip()

    if not device_token:

        device_token = getpass.getpass(
            "Enter device token: "
        ).strip()

    return device_id, device_token


def validate_job(job, device_id, expected_status):

    if not isinstance(job, dict):

        return False

    if (
        job.get("jobAvailable") is not True
        or not isinstance(job.get("requestId"), str)
        or not job.get("requestId")
        or job.get("deviceId") != device_id
        or job.get("status") != expected_status
        or job.get("requiresUserConsent") is not True
    ):

        return False

    action = job.get("action")

    if action in ALLOWED_DIAGNOSTICS:

        return (
            job.get("riskLevel") == "LOW"
            and job.get("requiresApproval") is False
            and job.get("requiresAdmin") is False
        )

    if action in ALLOWED_REMEDIATIONS:

        return (
            job.get("riskLevel") == "MEDIUM"
            and job.get("requiresApproval") is True
            and job.get("approvalGranted") is True
            and job.get("requiresAdmin") is True
        )

    return False


def show_action_information(job, executor):

    action = job["action"]

    policy = executor.get_action_policy(action)

    print("\n" + "=" * 60)
    print("NEW ENDPOINT EXECUTION REQUEST")
    print("=" * 60)

    print("Request ID:", job["requestId"])
    print("Ticket ID:", job.get("ticketId"))
    print("Ticket title:", repr(job.get("ticketTitle")))
    print("Action:", action)
    print("Risk level:", job.get("riskLevel"))
    print("Expires at:", job.get("expiresAt"))

    print("Description:", policy["description"])

    print(
        "Engineer approval:",
        "Granted"
        if job.get("approvalGranted") is True
        else "Not required"
    )

    print(
        "Administrator required:",
        "Yes" if policy["requiresAdmin"] else "No"
    )

    if action in ALLOWED_DIAGNOSTICS:

        print("\nThis is a read-only diagnostic.")
        print("No system settings will be modified.")

    if action in ALLOWED_REMEDIATIONS:

        print("\nWARNING: This action modifies system state.")
        print("Only proceed on an authorized test device.")

    if action in (
        "CHECK_NETWORK",
        "FLUSH_DNS_CACHE"
    ):

        print(
            "Network checks contact example.com "
            "and 1.1.1.1:443."
        )

    if action == "FLUSH_DNS_CACHE":

        print(
            "This action clears the local "
            "Windows DNS resolver cache."
        )

    if action == "RESTART_PRINT_SPOOLER":

        print(
            "Restarting Print Spooler may "
            "interrupt active print jobs."
        )

        print(
            "Do not proceed if printing is active "
            "or this is a shared production device."
        )


def process_job(client, executor):

    print("\nChecking for available jobs...")

    job = client.poll_job()

    if job.get("jobAvailable") is False:

        print(
            job.get(
                "message",
                "No execution jobs available."
            )
        )

        return

    if not validate_job(
        job,
        client.device_id,
        "AWAITING_CONSENT"
    ):

        print("Job failed local safety validation.")
        print("No action will be executed.")

        return

    request_id = job["requestId"]
    action = job["action"]

    policy = executor.get_action_policy(action)

    if policy is None:

        print("Unsupported local action.")

        return

    is_remediation = action in ALLOWED_REMEDIATIONS

    if (
        policy["riskLevel"] != job["riskLevel"]
        or policy["requiresAdmin"] != job["requiresAdmin"]
        or policy["type"] != (
            "REMEDIATION"
            if is_remediation
            else "DIAGNOSTIC"
        )
    ):

        print("Local action policy mismatch.")

        return

    show_action_information(job, executor)

    if policy["requiresAdmin"] and not executor.is_admin():

        print("\nAdministrator privileges are unavailable.")
        print("No system modification will be performed.")

        authorization = client.record_consent(
            request_id,
            False
        )

        print(
            "Backend status:",
            authorization.get("status")
        )

        return

    consent = input(
        "\nDo you authorize this action? (yes/no): "
    ).strip().lower() == "yes"

    if consent and is_remediation:

        consent = input(
            "Confirm system modification (yes/no): "
        ).strip().lower() == "yes"

    authorization = client.record_consent(
        request_id,
        consent
    )

    if not consent:

        print("\nConsent denied.")
        print("No action was executed.")

        print(
            "Backend status:",
            authorization.get("status")
        )

        return

    if not validate_job(
        authorization,
        client.device_id,
        "EXECUTING"
    ):

        print("\nBackend did not authorize execution.")
        print("No action was executed.")

        return

    if (
        authorization.get("requestId") != request_id
        or authorization.get("action") != action
        or authorization.get("ticketId") != job.get("ticketId")
    ):

        print("Authorization does not match the original job.")
        print("No action was executed.")

        return

    remediation_approved = (
        is_remediation
        and authorization.get("approvalGranted") is True
    )

    print("\nBackend authorization received.")
    print("Executing:", action)

    result = executor.execute(
        action,
        user_consent=True,
        remediation_approved=remediation_approved
    )

    print("\nLOCAL EXECUTION RESULT")

    display_json(result)

    print("\nSubmitting execution evidence...")

    try:

        saved_result = client.submit_result(
            request_id,
            result
        )

    except EndpointApiError as error:

        print("Result submission failed:", error)
        print("Request ID:", request_id)
        print("Do not rerun the action automatically.")
        print("Manual review is required.")

        return

    print("\nBACKEND EXECUTION OUTCOME")

    print(
        "Request ID:",
        saved_result.get("requestId")
    )

    print(
        "Status:",
        saved_result.get("status")
    )

    print(
        "Issue resolved:",
        saved_result.get("issueResolved")
    )

    if saved_result.get("status") == "AWAITING_VERIFICATION":

        print(
            "\nRemediation completed."
        )

        print(
            "Confirm whether the original issue "
            "is fixed through the UNIHELP AI application."
        )

    elif saved_result.get("status") == "DIAGNOSTIC_COMPLETED":

        print(
            "\nDiagnostic completed."
        )

        print(
            "The original ticket remains unresolved."
        )

    elif saved_result.get("status") == "FAILED":

        print(
            "\nExecution failed. IT support review is required."
        )


def main():

    print("=" * 60)
    print("UNIHELP AI - CONNECTED ENDPOINT AGENT")
    print("=" * 60)

    if platform.system() != "Windows":

        print("Only Windows endpoints are supported.")

        return

    try:

        device_id, device_token = get_credentials()

        client = EndpointApiClient(
            device_id,
            device_token
        )

        executor = ActionExecutor()

        print("\nAuthenticating endpoint device...")

        heartbeat = client.heartbeat()

        if (
            heartbeat.get("authenticated") is not True
            or heartbeat.get("deviceId") != device_id
        ):

            print("Device authentication could not be verified.")

            return

        print("Device authentication successful.")
        print("Device:", heartbeat.get("deviceName"))

        print(
            "Administrator privileges:",
            "Available"
            if executor.is_admin()
            else "Not available"
        )

        while True:

            print("\n" + "-" * 60)
            print("1. Check for execution job")
            print("2. Send heartbeat")
            print("3. Exit")
            print("-" * 60)

            choice = input(
                "Select an option: "
            ).strip()

            if choice == "1":

                process_job(client, executor)

            elif choice == "2":

                heartbeat = client.heartbeat()

                print(
                    "Last seen:",
                    heartbeat.get("lastSeenAt")
                )

            elif choice == "3":

                print("Endpoint Agent stopped.")

                break

            else:

                print("Invalid option.")

    except EndpointApiError as error:

        print("\nEndpoint communication error:", error)

    except ValueError as error:

        print("\nConfiguration error:", error)

    except (KeyboardInterrupt, EOFError):

        print("\nEndpoint Agent stopped by the user.")


if __name__ == "__main__":

    main()