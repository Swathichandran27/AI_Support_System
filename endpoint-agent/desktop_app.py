import ctypes
import json
import platform
import queue
import socket
from datetime import datetime
from tkinter import messagebox

import customtkinter as ctk

from action_executor import ActionExecutor
from background_worker import BackgroundWorker

from credential_store import (
    load_credentials,
    save_credentials,
    delete_credentials,
    validate_credentials
)


ctk.set_appearance_mode("dark")
ctk.set_default_color_theme("blue")


# --------------------------------------------------
# APPLICATION THEME
# --------------------------------------------------

BG = "#080F1C"
PANEL = "#111C2E"
CARD = "#18263A"
BORDER = "#29394F"

PRIMARY = "#0891B2"
PRIMARY_HOVER = "#0E7490"

TEXT = "#F1F5F9"
MUTED = "#94A3B8"

GREEN = "#22C55E"
RED = "#EF4444"
AMBER = "#F59E0B"


ACTION_NAMES = {
    "CHECK_DISK_SPACE": "Check Disk Space",
    "CHECK_NETWORK": "Check Network Connectivity",
    "CHECK_PRINT_SPOOLER": "Check Print Spooler",
    "FLUSH_DNS_CACHE": "Flush DNS Cache",
    "RESTART_PRINT_SPOOLER": "Restart Print Spooler"
}


class AuraITDesktop(ctk.CTk):

    def __init__(self):

        super().__init__()

        self.title("AuraIT | Endpoint Assistant")

        self.geometry("1050x720")
        self.minsize(900, 650)

        self.configure(fg_color=BG)

        self.events = queue.Queue()

        self.worker = None
        self.credentials = None

        self.consent_window = None
        self.pending_request_id = None

        self.closing = False
        self.disconnecting = False
        self.executing = False

        self.executor = ActionExecutor()

        self.protocol(
            "WM_DELETE_WINDOW",
            self.on_close
        )

        self.build_interface()

        self.after(
            150,
            self.process_events
        )

        self.after(
            400,
            self.restore_connection
        )

    # --------------------------------------------------
    # MAIN INTERFACE
    # --------------------------------------------------

    def build_interface(self):

        self.grid_columnconfigure(1, weight=1)
        self.grid_rowconfigure(0, weight=1)

        self.build_sidebar()
        self.content = ctk.CTkScrollableFrame(
           self,
           fg_color=BG,
           corner_radius=0,
           scrollbar_button_color=BORDER,
           scrollbar_button_hover_color=PRIMARY
          )

        self.content.grid(
            row=0,
            column=1,
            sticky="nsew",
            padx=24,
            pady=24
        )

        self.content.grid_columnconfigure(
            0,
            weight=1
        )

       

        self.build_header()
        self.build_status_cards()
        self.build_device_card()
        self.build_enrollment_card()
        self.build_activity_card()

    # --------------------------------------------------
    # SIDEBAR
    # --------------------------------------------------

    def build_sidebar(self):

        sidebar = ctk.CTkFrame(
            self,
            width=220,
            fg_color=PANEL,
            corner_radius=0
        )

        sidebar.grid(
            row=0,
            column=0,
            sticky="nsew"
        )

        sidebar.grid_propagate(False)

        ctk.CTkLabel(
            sidebar,
            text="AuraIT",
            font=("Segoe UI", 32, "bold"),
            text_color="#22D3EE"
        ).pack(
            anchor="w",
            padx=24,
            pady=(32, 0)
        )

        ctk.CTkLabel(
            sidebar,
            text="ENDPOINT ASSISTANT",
            font=("Segoe UI", 11, "bold"),
            text_color=MUTED
        ).pack(
            anchor="w",
            padx=24,
            pady=(0, 35)
        )

        ctk.CTkLabel(
            sidebar,
            text="WORKSPACE",
            text_color=MUTED,
            font=("Segoe UI", 11, "bold")
        ).pack(
            anchor="w",
            padx=24
        )

        ctk.CTkButton(
            sidebar,
            text="Overview",
            anchor="w",
            height=42,
            fg_color=CARD,
            hover_color=CARD,
            command=self.focus_overview
        ).pack(
            fill="x",
            padx=16,
            pady=(12, 6)
        )

        ctk.CTkButton(
            sidebar,
            text="Clear Activity",
            anchor="w",
            height=42,
            fg_color="transparent",
            hover_color=CARD,
            command=self.clear_activity
        ).pack(
            fill="x",
            padx=16,
            pady=6
        )

        ctk.CTkButton(
            sidebar,
            text="About AuraIT",
            anchor="w",
            height=42,
            fg_color="transparent",
            hover_color=CARD,
            command=self.show_about
        ).pack(
            fill="x",
            padx=16,
            pady=6
        )

        ctk.CTkLabel(
            sidebar,
            text="AuraIT Endpoint v1.0\nWindows Edition",
            justify="left",
            text_color=MUTED,
            font=("Segoe UI", 12)
        ).pack(
            side="bottom",
            anchor="w",
            padx=24,
            pady=25
        )

    # --------------------------------------------------
    # HEADER
    # --------------------------------------------------

    def build_header(self):

        header = ctk.CTkFrame(
            self.content,
            fg_color="transparent"
        )

        header.grid(
            row=0,
            column=0,
            sticky="ew",
            pady=(0, 20)
        )

        header.grid_columnconfigure(
            0,
            weight=1
        )

        ctk.CTkLabel(
            header,
            text="Endpoint Overview",
            font=("Segoe UI", 28, "bold"),
            text_color=TEXT
        ).grid(
            row=0,
            column=0,
            sticky="w"
        )

        ctk.CTkLabel(
            header,
            text="Secure AI-assisted IT support",
            font=("Segoe UI", 13),
            text_color=MUTED
        ).grid(
            row=1,
            column=0,
            sticky="w"
        )

        self.connection_badge = ctk.CTkLabel(
            header,
            text="OFFLINE",
            width=125,
            height=34,
            corner_radius=8,
            fg_color=CARD,
            text_color=MUTED,
            font=("Segoe UI", 12, "bold")
        )

        self.connection_badge.grid(
            row=0,
            column=1,
            rowspan=2,
            padx=5
        )

    # --------------------------------------------------
    # STATUS CARDS
    # --------------------------------------------------

    def build_status_cards(self):

        container = ctk.CTkFrame(
            self.content,
            fg_color="transparent"
        )

        container.grid(
            row=1,
            column=0,
            sticky="ew",
            pady=(0, 15)
        )

        for index in range(3):

            container.grid_columnconfigure(
                index,
                weight=1,
                uniform="status"
            )

        self.connection_value = self.status_card(
            container,
            0,
            "SERVER CONNECTION",
            "Disconnected",
            MUTED
        )

        self.monitoring_value = self.status_card(
            container,
            1,
            "MONITORING",
            "Inactive",
            MUTED
        )

        self.privilege_value = self.status_card(
            container,
            2,
            "PRIVILEGES",
            (
                "Administrator"
                if self.executor.is_admin()
                else "Standard User"
            ),
            (
                GREEN
                if self.executor.is_admin()
                else AMBER
            )
        )

    def status_card(
        self,
        parent,
        column,
        title,
        value,
        color
    ):

        card = ctk.CTkFrame(
            parent,
            fg_color=PANEL,
            corner_radius=12,
            border_width=1,
            border_color=BORDER
        )

        card.grid(
            row=0,
            column=column,
            sticky="ew",
            padx=4
        )

        ctk.CTkLabel(
            card,
            text=title,
            font=("Segoe UI", 10, "bold"),
            text_color=MUTED
        ).pack(
            anchor="w",
            padx=16,
            pady=(15, 4)
        )

        label = ctk.CTkLabel(
            card,
            text=value,
            font=("Segoe UI", 17, "bold"),
            text_color=color
        )

        label.pack(
            anchor="w",
            padx=16,
            pady=(0, 15)
        )

        return label

    # --------------------------------------------------
    # DEVICE INFORMATION
    # --------------------------------------------------

    def build_device_card(self):

        card = ctk.CTkFrame(
            self.content,
            fg_color=PANEL,
            corner_radius=12,
            border_width=1,
            border_color=BORDER
        )

        card.grid(
            row=2,
            column=0,
            sticky="ew",
            pady=(0, 15)
        )

        card.grid_columnconfigure(
            1,
            weight=1
        )

        ctk.CTkLabel(
            card,
            text="Device Information",
            font=("Segoe UI", 18, "bold"),
            text_color=TEXT
        ).grid(
            row=0,
            column=0,
            columnspan=2,
            sticky="w",
            padx=18,
            pady=(15, 8)
        )

        self.device_name = self.info_row(
            card,
            1,
            "Device name",
            socket.gethostname()
        )

        self.device_id_label = self.info_row(
            card,
            2,
            "Device ID",
            "Not connected"
        )

        self.last_seen = self.info_row(
            card,
            3,
            "Last heartbeat",
            "--"
        )

        self.info_row(
            card,
            4,
            "Operating system",
            platform.system()
        )

        self.info_row(
            card,
            5,
            "Backend server",
            "127.0.0.1:8080"
        )

        buttons = ctk.CTkFrame(
            card,
            fg_color="transparent"
        )

        buttons.grid(
            row=6,
            column=0,
            columnspan=2,
            sticky="ew",
            padx=18,
            pady=14
        )

        self.start_button = ctk.CTkButton(
            buttons,
            text="Start Monitoring",
            fg_color=PRIMARY,
            hover_color=PRIMARY_HOVER,
            command=self.start_monitoring,
            state="disabled"
        )

        self.start_button.pack(
            side="left",
            padx=(0, 10)
        )

        self.stop_button = ctk.CTkButton(
            buttons,
            text="Stop Monitoring",
            fg_color=CARD,
            hover_color=BORDER,
            command=self.stop_monitoring,
            state="disabled"
        )

        self.stop_button.pack(
            side="left",
            padx=(0, 10)
        )

        self.disconnect_button = ctk.CTkButton(
            buttons,
            text="Forget Device",
            fg_color="#7F1D1D",
            hover_color="#991B1B",
            command=self.disconnect_device,
            state="disabled"
        )

        self.disconnect_button.pack(
            side="left"
        )

    def info_row(
        self,
        parent,
        row,
        title,
        value
    ):

        ctk.CTkLabel(
            parent,
            text=title,
            text_color=MUTED,
            font=("Segoe UI", 12)
        ).grid(
            row=row,
            column=0,
            sticky="w",
            padx=18,
            pady=2
        )

        label = ctk.CTkLabel(
            parent,
            text=value,
            text_color=TEXT,
            font=("Segoe UI", 12)
        )

        label.grid(
            row=row,
            column=1,
            sticky="w",
            padx=18,
            pady=2
        )

        return label

    # --------------------------------------------------
    # DEVICE ENROLLMENT
    # --------------------------------------------------

    def build_enrollment_card(self):

        self.enrollment_card = ctk.CTkFrame(
            self.content,
            fg_color=PANEL,
            corner_radius=12,
            border_width=1,
            border_color=BORDER
        )

        self.enrollment_card.grid(
            row=3,
            column=0,
            sticky="ew",
            pady=(0, 15)
        )

        self.enrollment_card.grid_columnconfigure(
            0,
            weight=1
        )

        ctk.CTkLabel(
            self.enrollment_card,
            text="Connect Your Registered Device",
            font=("Segoe UI", 18, "bold"),
            text_color=TEXT
        ).grid(
            row=0,
            column=0,
            sticky="w",
            padx=18,
            pady=(15, 3)
        )

        ctk.CTkLabel(
            self.enrollment_card,
            text=(
                "Register your device in AuraIT website "
                "> My Devices."
            ),
            text_color=MUTED,
            font=("Segoe UI", 12)
        ).grid(
            row=1,
            column=0,
            sticky="w",
            padx=18
        )

        self.id_entry = ctk.CTkEntry(
            self.enrollment_card,
            placeholder_text="Registered Device ID",
            height=36,
            fg_color=CARD,
            border_color=BORDER
        )

        self.id_entry.grid(
            row=2,
            column=0,
            sticky="ew",
            padx=18,
            pady=(12, 8)
        )

        self.token_entry = ctk.CTkEntry(
            self.enrollment_card,
            placeholder_text="Device Token",
            show="*",
            height=36,
            fg_color=CARD,
            border_color=BORDER
        )

        self.token_entry.grid(
            row=3,
            column=0,
            sticky="ew",
            padx=18,
            pady=(0, 10)
        )

        self.connect_button = ctk.CTkButton(
            self.enrollment_card,
            text="Connect Device",
            height=36,
            fg_color=PRIMARY,
            hover_color=PRIMARY_HOVER,
            command=self.connect_device
        )

        self.connect_button.grid(
            row=4,
            column=0,
            sticky="ew",
            padx=18,
            pady=(0, 15)
        )

    # --------------------------------------------------
    # ACTIVITY LOG
    # --------------------------------------------------

    def build_activity_card(self):

        card = ctk.CTkFrame(
            self.content,
            fg_color=PANEL,
            corner_radius=12,
            border_width=1,
            border_color=BORDER
        )

        card.grid(
            row=4,
            column=0,
            sticky="nsew"
        )

        card.grid_columnconfigure(
            0,
            weight=1
        )

        card.grid_rowconfigure(
            1,
            weight=1
        )

        ctk.CTkLabel(
            card,
            text="Endpoint Activity",
            font=("Segoe UI", 18, "bold"),
            text_color=TEXT
        ).grid(
            row=0,
            column=0,
            sticky="w",
            padx=18,
            pady=12
        )

        self.activity = ctk.CTkTextbox(
            card,
            fg_color=BG,
            text_color=TEXT,
            font=("Consolas", 12),
            corner_radius=8,
            height=100,
            wrap="word"
        )

        self.activity.grid(
            row=1,
            column=0,
            sticky="nsew",
            padx=14,
            pady=(0, 14)
        )

        self.activity.configure(
            state="disabled"
        )

        self.log(
            "AuraIT Endpoint Assistant initialized."
        )

    def log(self, message):

        timestamp = datetime.now().strftime(
            "%H:%M:%S"
        )

        self.activity.configure(
            state="normal"
        )

        self.activity.insert(
            "end",
            f"[{timestamp}] {message}\n"
        )

        self.activity.see("end")

        self.activity.configure(
            state="disabled"
        )

    def clear_activity(self):

        self.activity.configure(
            state="normal"
        )

        self.activity.delete(
            "1.0",
            "end"
        )

        self.activity.configure(
            state="disabled"
        )

        self.log("Activity cleared.")

    # --------------------------------------------------
    # CONNECTION MANAGEMENT
    # --------------------------------------------------

    def restore_connection(self):

        try:

            credentials = load_credentials()

            if credentials:

                self.credentials = credentials

                self.log(
                    "Saved device credentials found."
                )

                self.enrollment_card.grid_remove()

                self.start_monitoring()

            else:

                self.log(
                    "Waiting for device enrollment."
                )

        except RuntimeError as error:

            self.log(str(error))

            self.enrollment_card.grid()

    def connect_device(self):

        device_id = self.id_entry.get().strip()

        device_token = self.token_entry.get().strip()

        try:

            validate_credentials(
                device_id,
                device_token
            )

            self.credentials = (
                device_id,
                device_token
            )

            self.connect_button.configure(
                state="disabled"
            )

            self.log(
                "Authenticating registered device..."
            )

            self.start_monitoring()

        except ValueError as error:

            messagebox.showerror(
                "Invalid Credentials",
                str(error),
                parent=self
            )

    def start_monitoring(self):

        if self.closing or self.disconnecting:
            return

        if (
            self.worker
            and self.worker.is_running()
        ):
            return

        if not self.credentials:

            messagebox.showwarning(
                "Device Required",
                "Connect your registered device first.",
                parent=self
            )

            return

        device_id, device_token = self.credentials

        try:

            self.worker = BackgroundWorker(
                device_id,
                device_token,
                self.events
            )

            self.connection_badge.configure(
                text="CONNECTING",
                text_color=AMBER
            )

            self.connection_value.configure(
                text="Connecting...",
                text_color=AMBER
            )

            self.start_button.configure(
                state="disabled"
            )

            self.connect_button.configure(
                state="disabled"
            )

            self.stop_button.configure(
                state="normal"
            )

            self.disconnect_button.configure(
                state="normal"
            )

            self.worker.start()

        except Exception:

            self.log(
                "Unable to initialize endpoint worker."
            )

            self.connect_button.configure(
                state="normal"
            )

    def stop_monitoring(self):

        if self.executing:

            messagebox.showwarning(
                "Execution In Progress",
                "Wait until the current action finishes.",
                parent=self
            )

            return

        if self.worker:

            self.worker.stop()

        self.close_consent_window()

        self.monitoring_value.configure(
            text="Stopping...",
            text_color=AMBER
        )

        self.stop_button.configure(
            state="disabled"
        )

        self.log("Stopping endpoint monitoring...")

    def disconnect_device(self):

        if self.executing:

            messagebox.showwarning(
                "Execution In Progress",
                "Wait until the current action finishes.",
                parent=self
            )

            return

        confirmed = messagebox.askyesno(
            "Forget Device",
            (
                "Remove saved credentials from this computer?\n\n"
                "This does not deactivate the device "
                "on the AuraIT website."
            ),
            parent=self
        )

        if not confirmed:
            return

        self.disconnecting = True

        if self.worker:
            self.worker.stop()

        self.close_consent_window()

        self.finish_disconnect()

    def finish_disconnect(self):

        if (
            self.worker
            and self.worker.is_running()
        ):

            self.after(
                200,
                self.finish_disconnect
            )

            return

        try:

            delete_credentials()

        except OSError:

            self.disconnecting = False

            self.log(
                "Unable to remove saved credentials."
            )

            return

        self.credentials = None
        self.worker = None

        self.disconnecting = False

        self.id_entry.delete(0, "end")
        self.token_entry.delete(0, "end")

        self.device_id_label.configure(
            text="Not connected"
        )

        self.last_seen.configure(
            text="--"
        )

        self.enrollment_card.grid()

        self.connect_button.configure(
            state="normal"
        )

        self.start_button.configure(
            state="disabled"
        )

        self.disconnect_button.configure(
            state="disabled"
        )

        self.set_offline()

        self.log(
            "Local device credentials removed."
        )

    def set_offline(self):

        self.connection_badge.configure(
            text="OFFLINE",
            text_color=MUTED
        )

        self.connection_value.configure(
            text="Disconnected",
            text_color=MUTED
        )

        self.monitoring_value.configure(
            text="Inactive",
            text_color=MUTED
        )

        self.stop_button.configure(
            state="disabled"
        )

    # --------------------------------------------------
    # WORKER EVENTS
    # --------------------------------------------------

    def process_events(self):

        try:

            while True:

                event = self.events.get_nowait()

                self.handle_event(event)

        except queue.Empty:

            pass

        if self.winfo_exists():

            self.after(
                150,
                self.process_events
            )

    def handle_event(self, event):

        event_type = event.get("type")

        if event_type == "connected":

            if self.closing or self.disconnecting:
                return

            self.connection_badge.configure(
                text="CONNECTED",
                text_color=GREEN
            )

            self.connection_value.configure(
                text="Connected",
                text_color=GREEN
            )

            self.monitoring_value.configure(
                text="Active",
                text_color=GREEN
            )

            self.device_name.configure(
                text=event.get("deviceName")
                or socket.gethostname()
            )

            self.device_id_label.configure(
                text=event.get("deviceId", "--")
            )

            self.last_seen.configure(
                text=datetime.now().strftime(
                    "%d %b %Y, %H:%M:%S"
                )
            )

            if self.credentials:

                try:

                    save_credentials(
                        *self.credentials
                    )

                except Exception:

                    self.log(
                        "Connected, but credentials "
                        "could not be saved securely."
                    )

            self.token_entry.delete(
                0,
                "end"
            )

            self.enrollment_card.grid_remove()

            self.log(
                "Device authenticated. Heartbeat successful."
            )

        elif event_type == "idle":

            if not self.executing:

                self.monitoring_value.configure(
                    text="Active",
                    text_color=GREEN
                )

        elif event_type == "consent_required":

            if self.closing or self.disconnecting:

                self.worker.submit_decision(
                    event["job"]["requestId"],
                    False
                )

                return

            self.show_consent_popup(
                event["job"],
                event["policy"]
            )

        elif event_type == "consent_closed":

            if (
                event.get("requestId")
                == self.pending_request_id
            ):

                self.close_consent_window()

        elif event_type == "executing":

            self.executing = True

            self.monitoring_value.configure(
                text="Executing",
                text_color=AMBER
            )

            self.stop_button.configure(
                state="disabled"
            )

            self.disconnect_button.configure(
                state="disabled"
            )

            action = event.get("action")

            self.log(
                "Executing: "
                + ACTION_NAMES.get(action, action)
            )

        elif event_type == "local_result":

            result = event.get(
                "result",
                {}
            )

            self.log(
                result.get(
                    "message",
                    "Local action completed."
                )
            )

            details = result.get("details", {})

            if (
                result.get("action")
                == "CHECK_DISK_SPACE"
            ):

                self.log(
                    "Disk free: "
                    + str(
                        details.get(
                            "freePercentage",
                            "--"
                        )
                    )
                    + "%"
                )

            self.log(
                "Submitting execution evidence..."
            )

        elif event_type == "completed":

            self.executing = False

            self.stop_button.configure(
                state="normal"
            )

            self.disconnect_button.configure(
                state="normal"
            )

            result = event.get("result", {})

            status = result.get(
                "status",
                "UNKNOWN"
            )

            self.log(
                f"Backend outcome: {status}"
            )

            if status == "AWAITING_VERIFICATION":

                self.log(
                    "Confirm the original issue "
                    "on the AuraIT website."
                )

            elif status == "DIAGNOSTIC_COMPLETED":

                self.log(
                    "Diagnostic completed. "
                    "Ticket remains unresolved."
                )

            elif status == "FAILED":

                self.log(
                    "Execution failed. "
                    "IT support review required."
                )

            self.monitoring_value.configure(
                text="Active",
                text_color=GREEN
            )

        elif event_type == "activity":

            self.log(
                event.get("message", "")
            )

        elif event_type == "error":

            self.log(
                "ERROR: "
                + event.get("message", "")
            )

        elif event_type == "disconnected":

            self.connection_badge.configure(
                text="RECONNECTING",
                text_color=AMBER
            )

            self.connection_value.configure(
                text="Disconnected",
                text_color=RED
            )

            self.monitoring_value.configure(
                text="Reconnecting",
                text_color=AMBER
            )

            self.log(
                event.get(
                    "message",
                    "Connection interrupted."
                )
            )

        elif event_type == "stopped":

            self.executing = False

            self.close_consent_window()

            self.set_offline()

            self.log(
                "Endpoint monitoring stopped."
            )

            if not self.disconnecting:

                self.connect_button.configure(
                    state="normal"
                )

                if self.credentials:

                    self.start_button.configure(
                        state="normal"
                    )

                    self.disconnect_button.configure(
                        state="normal"
                    )

                if not self.closing:

                    self.enrollment_card.grid()

    # --------------------------------------------------
    # EMPLOYEE CONSENT POPUP
    # --------------------------------------------------

    def show_consent_popup(self, job, policy):

        self.close_consent_window()

        request_id = job["requestId"]
        action = job["action"]

        is_remediation = (
            policy["type"] == "REMEDIATION"
        )

        self.pending_request_id = request_id

        self.monitoring_value.configure(
            text="Consent Required",
            text_color=AMBER
        )

        self.log(
            "Incoming request: "
            + ACTION_NAMES.get(action, action)
        )

        popup = ctk.CTkToplevel(self)

        self.consent_window = popup

        popup.title(
            "AuraIT | Authorization Required"
        )

        popup.geometry("570x590")
        popup.resizable(False, False)
        popup.configure(fg_color=BG)

        popup.attributes(
            "-topmost",
            True
        )

        popup.transient(self)

        popup.protocol(
            "WM_DELETE_WINDOW",
            lambda: self.submit_consent(
                request_id,
                False
            )
        )

        frame = ctk.CTkFrame(
            popup,
            fg_color=PANEL,
            corner_radius=14
        )

        frame.pack(
            fill="both",
            expand=True,
            padx=18,
            pady=18
        )

        ctk.CTkLabel(
            frame,
            text="AuraIT",
            font=("Segoe UI", 26, "bold"),
            text_color="#22D3EE"
        ).pack(
            anchor="w",
            padx=20,
            pady=(20, 0)
        )

        ctk.CTkLabel(
            frame,
            text="Employee authorization required",
            font=("Segoe UI", 14),
            text_color=MUTED
        ).pack(
            anchor="w",
            padx=20,
            pady=(0, 18)
        )

        ctk.CTkLabel(
            frame,
            text=ACTION_NAMES.get(
                action,
                action
            ),
            font=("Segoe UI", 22, "bold"),
            text_color=TEXT
        ).pack(
            anchor="w",
            padx=20
        )

        ctk.CTkLabel(
            frame,
            text=(
                f"Ticket #{job.get('ticketId')} - "
                f"{str(job.get('ticketTitle', ''))[:100]}"
            ),
            wraplength=470,
            justify="left",
            text_color=MUTED
        ).pack(
            anchor="w",
            padx=20,
            pady=(5, 10)
        )

        ctk.CTkLabel(
            frame,
            text=(
                "MEDIUM RISK"
                if is_remediation
                else "LOW RISK"
            ),
            text_color=(
                AMBER
                if is_remediation
                else GREEN
            ),
            font=("Segoe UI", 13, "bold")
        ).pack(
            anchor="w",
            padx=20
        )

        ctk.CTkLabel(
            frame,
            text=policy["description"],
            wraplength=470,
            justify="left",
            text_color=TEXT,
            font=("Segoe UI", 14)
        ).pack(
            anchor="w",
            padx=20,
            pady=12
        )

        approval_text = (
            "IT engineer approval: Granted\n"
            "Administrator privileges: Required"
            if is_remediation
            else
            "IT engineer approval: Not required\n"
            "Administrator privileges: Not required"
        )

        ctk.CTkLabel(
            frame,
            text=approval_text,
            justify="left",
            text_color=MUTED
        ).pack(
            anchor="w",
            padx=20
        )

        warning = (
            "This action modifies system state."
            if is_remediation
            else
            "This is a read-only diagnostic. "
            "No system settings will be modified."
        )

        if action in (
            "CHECK_NETWORK",
            "FLUSH_DNS_CACHE"
        ):

            warning += (
                "\nNetwork checks contact "
                "example.com and 1.1.1.1:443."
            )

        if action == "RESTART_PRINT_SPOOLER":

            warning += (
                "\nRestarting Print Spooler may "
                "interrupt active print jobs."
            )

        ctk.CTkLabel(
            frame,
            text=warning,
            wraplength=470,
            justify="left",
            text_color=(
                AMBER
                if is_remediation
                else MUTED
            )
        ).pack(
            anchor="w",
            padx=20,
            pady=12
        )

        confirmation = ctk.BooleanVar(
            value=False
        )

        if is_remediation:

            ctk.CTkCheckBox(
                frame,
                text="I authorize this system modification.",
                variable=confirmation,
                text_color=TEXT
            ).pack(
                anchor="w",
                padx=20,
                pady=8
            )

        def allow_action():

            if (
                is_remediation
                and not confirmation.get()
            ):

                messagebox.showwarning(
                    "Confirmation Required",
                    "Confirm the system modification first.",
                    parent=popup
                )

                return

            self.submit_consent(
                request_id,
                True
            )

        buttons = ctk.CTkFrame(
            frame,
            fg_color="transparent"
        )

        buttons.pack(
            side="bottom",
            fill="x",
            padx=20,
            pady=20
        )

        buttons.grid_columnconfigure(
            (0, 1),
            weight=1
        )

        ctk.CTkButton(
            buttons,
            text="Decline",
            height=42,
            fg_color=CARD,
            hover_color=BORDER,
            command=lambda: self.submit_consent(
                request_id,
                False
            )
        ).grid(
            row=0,
            column=0,
            sticky="ew",
            padx=(0, 5)
        )

        ctk.CTkButton(
            buttons,
            text="Allow Action",
            height=42,
            fg_color=PRIMARY,
            hover_color=PRIMARY_HOVER,
            command=allow_action
        ).grid(
            row=0,
            column=1,
            sticky="ew",
            padx=(5, 0)
        )

        popup.lift()
        popup.focus_force()

    def submit_consent(
        self,
        request_id,
        allowed
    ):

        if (
            request_id
            != self.pending_request_id
        ):
            return

        if self.worker:

            self.worker.submit_decision(
                request_id,
                allowed
            )

        self.log(
            "Employee consent granted."
            if allowed
            else "Employee consent declined."
        )

        self.close_consent_window()

        self.monitoring_value.configure(
            text="Authorizing...",
            text_color=AMBER
        )

    def close_consent_window(self):

        if self.consent_window:

            try:

                self.consent_window.destroy()

            except Exception:

                pass

        self.consent_window = None

        self.pending_request_id = None

    # --------------------------------------------------
    # GENERAL APPLICATION ACTIONS
    # --------------------------------------------------

    def focus_overview(self):

        self.lift()
        self.focus_set()

    def show_about(self):

        messagebox.showinfo(
            "About AuraIT",
            (
                "AuraIT Endpoint Assistant v1.0\n\n"
                "AI-assisted IT Support System\n\n"
                "Secure device authentication\n"
                "Automatic request monitoring\n"
                "Employee consent management\n"
                "Controlled endpoint remediation\n\n"
                "Windows Edition"
            ),
            parent=self
        )

    # --------------------------------------------------
    # SAFE SHUTDOWN
    # --------------------------------------------------

    def on_close(self):

        if self.closing:
            return

        if self.executing:

            messagebox.showwarning(
                "Execution In Progress",
                "Wait until the current action finishes.",
                parent=self
            )

            return

        confirmed = messagebox.askyesno(
            "Exit AuraIT",
            (
                "Close the endpoint application?\n\n"
                "Automatic monitoring will stop."
            ),
            parent=self
        )

        if not confirmed:
            return

        self.closing = True

        if self.worker:
            self.worker.stop()

        self.close_consent_window()

        self.log(
            "Closing endpoint application..."
        )

        self.finish_close()

    def finish_close(self):

        if (
            self.worker
            and self.worker.is_running()
        ):

            self.after(
                200,
                self.finish_close
            )

            return

        self.destroy()


# --------------------------------------------------
# SINGLE INSTANCE PROTECTION
# --------------------------------------------------

def main():

    if platform.system() != "Windows":

        raise RuntimeError(
            "AuraIT Endpoint Assistant supports Windows only."
        )

    kernel32 = ctypes.windll.kernel32

    kernel32.CreateMutexW.argtypes = [
        ctypes.c_void_p,
        ctypes.c_int,
        ctypes.c_wchar_p
    ]

    kernel32.CreateMutexW.restype = (
        ctypes.c_void_p
    )

    kernel32.CloseHandle.argtypes = [
        ctypes.c_void_p
    ]

    kernel32.CloseHandle.restype = (
        ctypes.c_int
    )

    kernel32.GetLastError.restype = (
        ctypes.c_ulong
    )

    mutex = kernel32.CreateMutexW(
        None,
        False,
        "Local\\AuraITEndpointAssistant"
    )

    last_error = kernel32.GetLastError()

    if not mutex:

        raise RuntimeError(
            "Unable to initialize application lock."
        )

    if last_error == 183:

        kernel32.CloseHandle(mutex)

        ctypes.windll.user32.MessageBoxW(
            None,
            "AuraIT Endpoint Assistant is already running.",
            "AuraIT",
            0x40
        )

        return

    try:

        app = AuraITDesktop()

        app.mainloop()

    finally:

        kernel32.CloseHandle(mutex)


if __name__ == "__main__":

    main()