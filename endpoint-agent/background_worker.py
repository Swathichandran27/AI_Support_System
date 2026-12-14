import queue
import threading
import time

from action_executor import ActionExecutor
from api_client import EndpointApiClient, EndpointApiError
from agent import validate_job, ALLOWED_REMEDIATIONS


class BackgroundWorker:

    POLL_INTERVAL = 5
    HEARTBEAT_INTERVAL = 30
    CONSENT_TIMEOUT = 120

    def __init__(
        self,
        device_id,
        device_token,
        events
    ):

        self.client = EndpointApiClient(
            device_id,
            device_token
        )

        self.executor = ActionExecutor()

        self.events = events
        self.decisions = queue.Queue()

        self.stop_event = threading.Event()

        self.thread = None

    def emit(self, event_type, **data):

        self.events.put({
            "type": event_type,
            **data
        })

    def start(self):

        if self.is_running():
            return

        self.stop_event.clear()

        self.thread = threading.Thread(
            target=self.run,
            daemon=True
        )

        self.thread.start()

    def is_running(self):

        return (
            self.thread is not None
            and self.thread.is_alive()
        )

    def stop(self):

        self.stop_event.set()

    def submit_decision(self, request_id, allowed):

        self.decisions.put((
            request_id,
            allowed is True
        ))

    def authenticate(self):

        heartbeat = self.client.heartbeat()

        if (
            heartbeat.get("authenticated") is not True
            or heartbeat.get("deviceId")
            != self.client.device_id
        ):

            raise EndpointApiError(
                "Device authentication failed.",
                status_code=401
            )

        self.emit(
            "connected",
            deviceName=heartbeat.get("deviceName"),
            deviceId=self.client.device_id,
            lastSeenAt=heartbeat.get("lastSeenAt"),
            isAdmin=self.executor.is_admin()
        )

    def wait_for_consent(self, request_id):

        deadline = (
            time.monotonic() + self.CONSENT_TIMEOUT
        )

        while (
            not self.stop_event.is_set()
            and time.monotonic() < deadline
        ):

            try:

                decision_id, allowed = (
                    self.decisions.get(timeout=0.5)
                )

                if decision_id == request_id:
                    return allowed

            except queue.Empty:
                continue

        return False

    def process_job(self, job):

        if not validate_job(
            job,
            self.client.device_id,
            "AWAITING_CONSENT"
        ):

            self.emit(
                "error",
                message="Job failed local safety validation."
            )

            return

        request_id = job["requestId"]
        action = job["action"]

        policy = self.executor.get_action_policy(action)

        is_remediation = action in ALLOWED_REMEDIATIONS

        if (
            policy is None
            or policy["riskLevel"] != job["riskLevel"]
            or policy["requiresAdmin"] != job["requiresAdmin"]
            or policy["type"] != (
                "REMEDIATION"
                if is_remediation
                else "DIAGNOSTIC"
            )
        ):

            self.emit(
                "error",
                message="Local action policy mismatch."
            )

            return

        if (
            policy["requiresAdmin"]
            and not self.executor.is_admin()
        ):

            self.client.record_consent(
                request_id,
                False
            )

            self.emit(
                "activity",
                message=(
                    "Remediation declined: administrator "
                    "privileges are unavailable."
                )
            )

            return

        self.emit(
            "consent_required",
            job=job,
            policy=policy
        )

        consent = self.wait_for_consent(request_id)

        self.emit(
            "consent_closed",
            requestId=request_id
        )

        if self.stop_event.is_set():
            consent = False

        try:

            authorization = self.client.record_consent(
                request_id,
                consent
            )

        except EndpointApiError as error:

            self.emit(
                "error",
                message=(
                    f"Consent submission failed: {error}. "
                    "No action was executed."
                )
            )

            return

        if not consent:

            self.emit(
                "activity",
                message="Action declined or consent timed out."
            )

            return

        if not validate_job(
            authorization,
            self.client.device_id,
            "EXECUTING"
        ):

            self.emit(
                "error",
                message="Backend did not authorize execution."
            )

            return

        if (
            authorization.get("requestId") != request_id
            or authorization.get("action") != action
            or authorization.get("ticketId")
            != job.get("ticketId")
        ):

            self.emit(
                "error",
                message="Execution authorization mismatch."
            )

            return

        if self.stop_event.is_set():

            self.emit(
                "error",
                message=(
                    "Agent stopped after authorization. "
                    "Manual request review is required."
                )
            )

            return

        self.emit(
            "executing",
            action=action,
            requestId=request_id
        )

        result = self.executor.execute(
            action,
            user_consent=True,
            remediation_approved=(
                is_remediation
                and authorization.get("approvalGranted")
                is True
            )
        )

        self.emit(
            "local_result",
            result=result
        )

        try:

            saved_result = self.client.submit_result(
                request_id,
                result
            )

        except EndpointApiError as error:

            self.emit(
                "error",
                message=(
                    f"Result submission failed: {error}. "
                    "Do not repeat the action automatically. "
                    f"Manual review required for {request_id}."
                )
            )

            self.stop_event.set()

            return

        self.emit(
            "completed",
            result=saved_result
        )

    def run(self):

        last_heartbeat = 0

        try:

            while not self.stop_event.is_set():

                try:

                    now = time.monotonic()

                    if (
                        last_heartbeat == 0
                        or now - last_heartbeat
                        >= self.HEARTBEAT_INTERVAL
                    ):

                        self.authenticate()

                        last_heartbeat = time.monotonic()

                    if self.stop_event.is_set():
                        break

                    job = self.client.poll_job()

                    if job.get("jobAvailable") is True:

                        self.process_job(job)

                    elif job.get("jobAvailable") is False:

                        self.emit("idle")

                    else:

                        self.emit(
                            "error",
                            message="Invalid polling response."
                        )

                except EndpointApiError as error:

                    last_heartbeat = 0

                    self.emit(
                        "disconnected",
                        message=str(error)
                    )

                    if error.status_code in (401, 403):

                        self.emit(
                            "error",
                            message=(
                                "Device access rejected. "
                                "Check device registration."
                            )
                        )

                        break

                self.stop_event.wait(
                    self.POLL_INTERVAL
                )

        except Exception:

            self.emit(
                "error",
                message=(
                    "Endpoint worker stopped unexpectedly. "
                    "Check the request status on the website."
                )
            )

        finally:

            self.emit("stopped")