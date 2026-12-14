import json
import os
import re
from pathlib import Path

import win32crypt


APP_DIRECTORY = (
    Path(os.environ["LOCALAPPDATA"]) / "AuraIT"
)

CREDENTIAL_FILE = APP_DIRECTORY / "device_credentials.dat"

CRYPTPROTECT_UI_FORBIDDEN = 0x01


def validate_credentials(device_id, device_token):

    if not re.fullmatch(
        r"[0-9a-fA-F-]{36}", device_id or ""
    ):
        raise ValueError("Invalid device ID.")

    if not re.fullmatch(
        r"[A-Za-z0-9_-]{43}", device_token or ""
    ):
        raise ValueError("Invalid device token.")


def save_credentials(device_id, device_token):

    validate_credentials(device_id, device_token)

    APP_DIRECTORY.mkdir(
        parents=True,
        exist_ok=True
    )

    payload = json.dumps({
        "deviceId": device_id,
        "deviceToken": device_token
    }).encode("utf-8")

    encrypted = win32crypt.CryptProtectData(
        payload,
        "AuraIT Endpoint Credentials",
        None,
        None,
        None,
        CRYPTPROTECT_UI_FORBIDDEN
    )

    temporary_file = CREDENTIAL_FILE.with_suffix(".tmp")

    try:

        temporary_file.write_bytes(encrypted)

        os.replace(
            temporary_file,
            CREDENTIAL_FILE
        )

    finally:

        temporary_file.unlink(missing_ok=True)


def load_credentials():

    if not CREDENTIAL_FILE.exists():
        return None

    try:

        encrypted = CREDENTIAL_FILE.read_bytes()

        _, decrypted = win32crypt.CryptUnprotectData(
            encrypted,
            None,
            None,
            None,
            CRYPTPROTECT_UI_FORBIDDEN
        )

        credentials = json.loads(
            decrypted.decode("utf-8")
        )

        device_id = credentials["deviceId"]
        device_token = credentials["deviceToken"]

        validate_credentials(
            device_id,
            device_token
        )

        return device_id, device_token

    except Exception:

        raise RuntimeError(
            "Saved device credentials could not be opened. "
            "Please reconnect your device."
        ) from None


def delete_credentials():

    CREDENTIAL_FILE.unlink(missing_ok=True)