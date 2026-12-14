import os
from typing import Dict, List, Any, Optional
import mysql.connector
from dotenv import load_dotenv

load_dotenv()

class RoutingService:
    """
    Routing Agent Service.
    Determines support team assignment, identifies eligible support engineers,
    selects the optimal engineer based on active workload, enforces priority rules,
    and executes transactional ticket assignments.
    """

    TEAM_MAP = {
        "SOFTWARE": "Software Support",
        "NETWORK": "Network Support",
        "VPN": "Network Support",
        "HARDWARE": "Hardware Support",
        "EMAIL": "Email Support",
        "PASSWORD": "Access Management",
        "OTHER": "General IT Support"
    }

    DEFAULT_TEAM = "General IT Support"
    VALID_PRIORITIES = {"LOW", "MEDIUM", "HIGH", "CRITICAL"}
    NON_ACTIVE_STATUSES = {"RESOLVED", "CLOSED"}

    def _query_mysql_engineers(self, assigned_team: str) -> List[Dict[str, Any]]:
        """
        Queries MySQL database for users with role='SUPPORT' belonging to assigned_team
        and calculates their active ticket workload.
        """
        engineers = []
        try:
            connection = mysql.connector.connect(
                host=os.getenv("MYSQL_HOST", "localhost"),
                database=os.getenv("MYSQL_DATABASE", "ticketing-system"),
                user=os.getenv("MYSQL_USER", "root"),
                password=os.environ["MYSQL_PASSWORD"] 
            )
            cursor = connection.cursor(dictionary=True)

            cursor.execute(
                """
                SELECT u.id AS engineerId, u.name AS name, d.department_name AS team
                FROM users u
                LEFT JOIN departments d ON u.department_id = d.id
                WHERE (u.role = 'SUPPORT' OR u.role = 'ROLE_SUPPORT') AND u.active = 1 AND d.department_name = %s
                """,
                (assigned_team,)
            )
            records = cursor.fetchall()

            if not records:
                cursor.execute(
                    """
                    SELECT u.id AS engineerId, u.name AS name, d.department_name AS team
                    FROM users u
                    LEFT JOIN departments d ON u.department_id = d.id
                    WHERE (u.role = 'SUPPORT' OR u.role = 'ROLE_SUPPORT') AND u.active = 1
                    """
                )
                records = cursor.fetchall()

            for r in records:
                eng_id = r["engineerId"]
                cursor.execute(
                    """
                    SELECT COUNT(*) AS activeCount
                    FROM tickets
                    WHERE assigned_to = %s AND UPPER(status) NOT IN ('RESOLVED', 'CLOSED')
                    """,
                    (eng_id,)
                )
                count_res = cursor.fetchone()
                active_count = count_res["activeCount"] if count_res else 0

                engineers.append({
                    "engineerId": eng_id,
                    "name": r["name"],
                    "activeTicketCount": active_count,
                    "role": "SUPPORT",
                    "team": r.get("team") or assigned_team
                })

            cursor.close()
            connection.close()
        except Exception as e:
            print("MySQL engineer query error:", e)
        return engineers

    def _filter_engineers_list(
        self,
        engineers_data: List[Dict[str, Any]],
        assigned_team: str,
        tickets_data: Optional[List[Dict[str, Any]]] = None
    ) -> List[Dict[str, Any]]:
        """
        Filters a provided list of engineer objects for role='SUPPORT' and team=assigned_team,
        calculating active ticket workload from tickets_data if activeTicketCount is not pre-populated.
        """
        eligible = []
        for eng in engineers_data:
            role = str(eng.get("role", "SUPPORT")).upper()
            team = str(eng.get("team", eng.get("department", eng.get("assignedTeam", "")))).strip()

            if role in ["SUPPORT", "ROLE_SUPPORT"] and eng.get("active", True) in (True, 1) and team.lower() == assigned_team.lower():
                eng_id = eng.get("engineerId") if eng.get("engineerId") is not None else eng.get("id")
                name = eng.get("name") or eng.get("engineerName") or f"Engineer {eng_id}"

                if "activeTicketCount" in eng:
                    active_count = eng["activeTicketCount"]
                elif tickets_data is not None:
                    active_count = sum(
                        1 for t in tickets_data
                        if (t.get("assignedToId") == eng_id or t.get("assigned_to") == eng_id)
                        and str(t.get("status", "")).upper() not in self.NON_ACTIVE_STATUSES
                    )
                else:
                    active_count = 0

                eligible.append({
                    "engineerId": eng_id,
                    "name": name,
                    "activeTicketCount": active_count,
                    "role": role,
                    "team": team
                })
        return eligible

    def _execute_mysql_assignment(
        self,
        ticket_id: int,
        engineer_id: int,
        assigned_team: str,
        all_engineers_data: Optional[List[Dict[str, Any]]] = None,
        mock_db: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Validates and executes ticket assignment in database (or mock DB context for testing).
        """
        # If mock_db is provided in test context, validate and perform assignment in memory
        if mock_db is not None:
            tickets_db = mock_db.get("tickets", {})
            users_db = mock_db.get("users", {})

            if ticket_id not in tickets_db:
                return {
                    "ticketId": ticket_id,
                    "routingDecision": "ASSIGNMENT_FAILED",
                    "assignmentStatus": "NOT_ASSIGNED",
                    "reason": "Ticket could not be found."
                }

            ticket = tickets_db[ticket_id]
            if ticket.get("assignedToId") is not None or ticket.get("assigned_to") is not None:
                return {
                    "ticketId": ticket_id,
                    "routingDecision": "ALREADY_ASSIGNED",
                    "assignmentStatus": "UNCHANGED",
                    "reason": "Ticket is already assigned to an engineer."
                }

            if engineer_id not in users_db:
                return {
                    "ticketId": ticket_id,
                    "routingDecision": "ASSIGNMENT_FAILED",
                    "assignmentStatus": "NOT_ASSIGNED",
                    "reason": "Selected engineer could not be found."
                }

            engineer = users_db[engineer_id]
            eng_role = str(engineer.get("role", "")).upper()
            if eng_role not in ["SUPPORT", "ROLE_SUPPORT"] or engineer.get("active", True) not in (True, 1):
                return {
                    "ticketId": ticket_id,
                    "routingDecision": "ASSIGNMENT_FAILED",
                    "assignmentStatus": "NOT_ASSIGNED",
                    "reason": "Selected user is not an eligible support engineer."
                }

            eng_team = str(engineer.get("team", engineer.get("department", ""))).strip()
            if eng_team.lower() != assigned_team.lower():
                return {
                    "ticketId": ticket_id,
                    "routingDecision": "ASSIGNMENT_FAILED",
                    "assignmentStatus": "NOT_ASSIGNED",
                    "reason": "Selected engineer does not belong to the assigned support team."
                }

            # Update mock record
            ticket["assignedToId"] = engineer_id
            ticket["status"] = "ASSIGNED"

            return {
                "ticketId": ticket_id,
                "assignedTeam": assigned_team,
                "assignedEngineer": {
                    "engineerId": engineer_id,
                    "name": engineer.get("name")
                },
                "routingDecision": "TICKET_ASSIGNED",
                "assignmentStatus": "ASSIGNED",
                "requiresEscalation": False,
                "reason": "Ticket successfully assigned to the selected engineer."
            }

        # Otherwise perform live MySQL database validation and update
        try:
            connection = mysql.connector.connect(
                host=os.getenv("MYSQL_HOST", "localhost"),
                database=os.getenv("MYSQL_DATABASE", "ticketing-system"),
                user=os.getenv("MYSQL_USER", "root"),
                password=os.getenv("MYSQL_PASSWORD", "srijavelusamy@05")
            )
            cursor = connection.cursor(dictionary=True)

            # 1. Validate Ticket existence and current assignment
            cursor.execute("SELECT id, assigned_to, status FROM tickets WHERE id = %s", (ticket_id,))
            ticket_row = cursor.fetchone()

            if not ticket_row:
                cursor.close()
                connection.close()
                return {
                    "ticketId": ticket_id,
                    "routingDecision": "ASSIGNMENT_FAILED",
                    "assignmentStatus": "NOT_ASSIGNED",
                    "reason": "Ticket could not be found."
                }

            if ticket_row.get("assigned_to") is not None:
                cursor.close()
                connection.close()
                return {
                    "ticketId": ticket_id,
                    "routingDecision": "ALREADY_ASSIGNED",
                    "assignmentStatus": "UNCHANGED",
                    "reason": "Ticket is already assigned to an engineer."
                }

            # 2. Validate Engineer existence, role, and department
            cursor.execute(
                """
                SELECT u.id, u.name, u.role, d.department_name
                FROM users u
                LEFT JOIN departments d ON u.department_id = d.id
                WHERE u.id = %s
                """,
                (engineer_id,)
            )
            user_row = cursor.fetchone()

            if not user_row:
                cursor.close()
                connection.close()
                return {
                    "ticketId": ticket_id,
                    "routingDecision": "ASSIGNMENT_FAILED",
                    "assignmentStatus": "NOT_ASSIGNED",
                    "reason": "Selected engineer could not be found."
                }

            if str(user_row.get("role", "")).upper() not in ["SUPPORT", "ROLE_SUPPORT"]:
                cursor.close()
                connection.close()
                return {
                    "ticketId": ticket_id,
                    "routingDecision": "ASSIGNMENT_FAILED",
                    "assignmentStatus": "NOT_ASSIGNED",
                    "reason": "Selected user is not an eligible support engineer."
                }

            user_team = str(user_row.get("department_name", "")).strip()
            if user_team.lower() != assigned_team.lower():
                cursor.close()
                connection.close()
                return {
                    "ticketId": ticket_id,
                    "routingDecision": "ASSIGNMENT_FAILED",
                    "assignmentStatus": "NOT_ASSIGNED",
                    "reason": "Selected engineer does not belong to the assigned support team."
                }

            # 3. Transactional update in MySQL
            cursor.execute(
                "UPDATE tickets SET assigned_to = %s, status = 'ASSIGNED' WHERE id = %s AND assigned_to IS NULL AND UPPER(status) NOT IN ('RESOLVED', 'CLOSED') AND EXISTS (SELECT 1 FROM users u WHERE u.id = %s AND u.active = 1 AND u.role = 'SUPPORT')",
                (engineer_id, ticket_id, engineer_id)
            )
            if cursor.rowcount != 1:
                raise RuntimeError("Assignment rejected: ticket or engineer is no longer eligible.")
            connection.commit()
            cursor.close()
            connection.close()

            return {
                "ticketId": ticket_id,
                "assignedTeam": assigned_team,
                "assignedEngineer": {
                    "engineerId": engineer_id,
                    "name": user_row.get("name")
                },
                "routingDecision": "TICKET_ASSIGNED",
                "assignmentStatus": "ASSIGNED",
                "requiresEscalation": False,
                "reason": "Ticket successfully assigned to the selected engineer."
            }
        except Exception as exc:
            return {
                "ticketId": ticket_id,
                "routingDecision": "ASSIGNMENT_FAILED",
                "assignmentStatus": "NOT_ASSIGNED",
                "reason": f"Database assignment error: {exc}"
            }

    def route_ticket(self, context: Dict[str, Any]) -> Dict[str, Any]:
        """
        Routing Execution Pipeline (Steps 1 to 5):
        1. Step 1: Category -> assignedTeam mapping.
        2. Step 2: Retrieve eligible engineers matching assignedTeam.
        3. Step 3: Calculate active ticket workload.
        4. Step 4: Priority-aware routing decision.
        5. Step 5: Actual ticket assignment execution (when executeAssignment=True).
        """
        ticket_id = context.get("ticketId") if context.get("ticketId") is not None else context.get("ticket_id")
        category_raw = context.get("category")
        priority_raw = context.get("priority")
        execute_assignment = context.get("executeAssignment", context.get("execute_assignment", False))

        category = str(category_raw).strip().upper() if category_raw else ""

        if "priority" not in context:
            priority = "MEDIUM"
        elif context["priority"] is None:
            priority = "INVALID"
        else:
            priority = str(context["priority"]).strip().upper()

        # Step 1: Category to Support Team mapping
        if category in self.TEAM_MAP:
            assigned_team = self.TEAM_MAP[category]
            team_decision = "TEAM_IDENTIFIED"
        else:
            assigned_team = self.DEFAULT_TEAM
            team_decision = "DEFAULT_TEAM"

        # Step 2: Identify Eligible Support Engineers & Step 3: Workload Calculation
        custom_engineers = context.get("engineers") if "engineers" in context else context.get("supportEngineers")
        tickets_data = context.get("tickets")

        if custom_engineers is not None and isinstance(custom_engineers, list):
            eligible_engineers = self._filter_engineers_list(custom_engineers, assigned_team, tickets_data)
        else:
            eligible_engineers = self._query_mysql_engineers(assigned_team)

        # Step 4: Priority-Aware Routing Logic
        requires_escalation = False
        selected_engineer = None

        if priority not in self.VALID_PRIORITIES:
            routing_decision = "INVALID_PRIORITY"
            reason = f"Priority '{priority_raw}' is invalid or missing."
        elif priority == "CRITICAL":
            routing_decision = "PRIORITY_ESCALATION_REQUIRED"
            requires_escalation = True
            selected_engineer = None
            reason = "CRITICAL priority requires escalation handling, but no seniority or escalation-level information is available."
        else:
            # Priorities: LOW, MEDIUM, HIGH
            if eligible_engineers:
                selected_engineer = min(
                    eligible_engineers,
                    key=lambda e: (e["activeTicketCount"], e["engineerId"])
                )
                requires_escalation = False
                if priority == "HIGH":
                    routing_decision = "HIGH_PRIORITY_ENGINEER_SELECTED"
                    reason = "HIGH priority ticket routed to the eligible engineer with the lowest active workload."
                elif priority == "LOW":
                    routing_decision = "ENGINEER_SELECTED"
                    reason = "LOW priority ticket follows workload-based engineer selection."
                else:  # MEDIUM
                    routing_decision = "ENGINEER_SELECTED"
                    reason = "MEDIUM priority ticket follows workload-based engineer selection."
            else:
                routing_decision = "NO_ENGINEER_AVAILABLE"
                requires_escalation = False
                reason = "No eligible support engineers are available for this team."

        # Step 5: Actual Ticket Assignment / Routing Execution
        if execute_assignment:
            if requires_escalation or priority == "CRITICAL":
                return {
                    "ticketId": ticket_id,
                    "routingDecision": "PRIORITY_ESCALATION_REQUIRED",
                    "assignmentStatus": "NOT_ASSIGNED",
                    "requiresEscalation": True,
                    "reason": "CRITICAL priority requires escalation handling, but no seniority or escalation-level information is available."
                }
            if priority not in self.VALID_PRIORITIES:
                return {
                    "ticketId": ticket_id,
                    "routingDecision": "INVALID_PRIORITY",
                    "assignmentStatus": "NOT_ASSIGNED",
                    "requiresEscalation": False,
                    "reason": f"Priority '{priority_raw}' is invalid or missing."
                }
            if not eligible_engineers or selected_engineer is None:
                return {
                    "ticketId": ticket_id,
                    "assignedTeam": assigned_team,
                    "routingDecision": "NO_ENGINEER_AVAILABLE",
                    "assignmentStatus": "NOT_ASSIGNED",
                    "requiresEscalation": False,
                    "reason": "No eligible support engineers are available for this team."
                }

            # Execute transactional assignment with full validation
            mock_db = context.get("mock_db")
            return self._execute_mysql_assignment(
                ticket_id=ticket_id,
                engineer_id=selected_engineer["engineerId"],
                assigned_team=assigned_team,
                all_engineers_data=custom_engineers,
                mock_db=mock_db
            )

        # Default Read-Only Pipeline Output (Steps 1â€“4)
        result: Dict[str, Any] = {}

        if ticket_id is not None:
            result["ticketId"] = ticket_id

        if category_raw is not None:
            result["category"] = category_raw

        if priority_raw is not None:
            result["priority"] = priority_raw

        result["assignedTeam"] = assigned_team
        result["teamDecision"] = team_decision
        result["eligibleEngineers"] = eligible_engineers
        result["selectedEngineer"] = selected_engineer
        result["routingDecision"] = routing_decision
        result["requiresEscalation"] = requires_escalation
        result["reason"] = reason

        return result
