import json
import re
import urllib.request
import urllib.error


class EndpointApiError(Exception):

    def __init__(self, message, status_code=None):
        super().__init__(message)
        self.status_code = status_code


class NoRedirectHandler(urllib.request.HTTPRedirectHandler):

    def redirect_request(
        self, req, fp, code, msg, headers, newurl
    ):
        return None


class EndpointApiClient:

    BASE_URL = "http://127.0.0.1:8080/api/endpoint-agent"

    TIMEOUT_SECONDS = 15

    def __init__(self, device_id, device_token):

        if not re.fullmatch(
            r"[0-9a-fA-F-]{36}", device_id or ""
        ):
            raise ValueError("Invalid device ID.")

        if not re.fullmatch(
            r"[A-Za-z0-9_-]{43}", device_token or ""
        ):
            raise ValueError("Invalid device token.")

        self.device_id = device_id
        self.device_token = device_token

        self.opener = urllib.request.build_opener(
            urllib.request.ProxyHandler({}),
            NoRedirectHandler()
        )

    def _post(self, endpoint, payload=None):

        if endpoint not in {
            "heartbeat",
            "poll",
            "consent",
            "result"
        }:
            raise ValueError("Unsupported API endpoint.")

        url = f"{self.BASE_URL}/{endpoint}"

        body = json.dumps(
            payload if payload is not None else {}
        ).encode("utf-8")

        headers = {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "X-Device-Id": self.device_id,
            "X-Device-Token": self.device_token
        }

        request = urllib.request.Request(
            url=url,
            data=body,
            headers=headers,
            method="POST"
        )

        try:

            with self.opener.open(
                request,
                timeout=self.TIMEOUT_SECONDS
            ) as response:

                raw = response.read(65537)

                if len(raw) > 65536:
                    raise EndpointApiError(
                        "Backend response exceeds size limit."
                    )

                data = json.loads(raw.decode("utf-8"))

                if not isinstance(data, dict):
                    raise EndpointApiError(
                        "Invalid backend response."
                    )

                return data

        except urllib.error.HTTPError as error:

            raise EndpointApiError(
                f"Backend rejected the request: HTTP {error.code}",
                status_code=error.code
            ) from None

        except (urllib.error.URLError, TimeoutError):

            raise EndpointApiError(
                "Backend connection failed or timed out."
            ) from None

        except (json.JSONDecodeError, UnicodeDecodeError):

            raise EndpointApiError(
                "Backend returned an invalid JSON response."
            ) from None

    def heartbeat(self):

        return self._post("heartbeat")

    def poll_job(self):

        return self._post("poll")

    def record_consent(self, request_id, consent):

        if not isinstance(consent, bool):
            raise ValueError("Consent must be a boolean.")

        return self._post(
            "consent",
            {
                "requestId": request_id,
                "consent": consent
            }
        )

    def submit_result(self, request_id, result):

        if not isinstance(result, dict):
            raise ValueError("Result must be a dictionary.")

        return self._post(
            "result",
            {
                "requestId": request_id,
                "result": result
            }
        )