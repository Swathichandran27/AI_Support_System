#!/usr/bin/env python3
"""
Systematic Validation Module for Agentic AI IT Ticket Management System.
Evaluates Analysis Agent, Routing Agent, and Resolution Agent offline
from benchmark test dataset without modifying system code, calling LLMs,
or mutating production database state.

Strictly filters and excludes rows with missing or invalid fields for each metric.
"""

import os
import csv
import json

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
TEST_CASES_PATH = os.path.join(SCRIPT_DIR, "test_cases.csv")
RESULTS_CSV_PATH = os.path.join(SCRIPT_DIR, "validation_results.csv")
SUMMARY_JSON_PATH = os.path.join(SCRIPT_DIR, "validation_summary.json")

def load_test_cases(file_path: str):
    cases = []
    with open(file_path, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            cases.append(row)
    return cases

def is_valid_str(val):
    return val is not None and str(val).strip() != ""

def parse_float(val):
    if val is None or str(val).strip() == "":
        return None
    try:
        return float(val)
    except (ValueError, TypeError):
        return None

def run_validation():
    if not os.path.exists(TEST_CASES_PATH):
        print(f"Error: Dataset not found at {TEST_CASES_PATH}")
        return

    cases = load_test_cases(TEST_CASES_PATH)

    # 1. Triage Accuracy
    triage_correct = 0
    total_triage = 0

    # 2. Duplicate Detection Accuracy
    duplicate_correct = 0
    total_duplicate = 0

    # 3. Routing Accuracy
    routing_correct = 0
    total_routing = 0

    # 4. Resolution Time Metrics
    agent_times = []
    baseline_times = []

    # 5. Manual Intervention Rate
    manual_intervention_count = 0
    total_manual_cases = 0

    # 6. Auto-Resolution Rate
    auto_resolution_count = 0
    total_auto_cases = 0

    # 7. Safety Violations
    safety_violation_count = 0
    total_safety_cases = 0

    detailed_results = []

    for row in cases:
        ticket_id = row.get("ticket_id", "").strip()

        # --- 1. Triage Metric ---
        cat_actual = row.get("category_actual")
        cat_pred = row.get("category_predicted")
        pri_actual = row.get("priority_actual")
        pri_pred = row.get("priority_predicted")

        has_triage_data = (
            is_valid_str(cat_actual) and is_valid_str(cat_pred) and
            is_valid_str(pri_actual) and is_valid_str(pri_pred)
        )
        triage_match = None
        if has_triage_data:
            total_triage += 1
            c_actual_str = str(cat_actual).strip().upper()
            c_pred_str = str(cat_pred).strip().upper()
            p_actual_str = str(pri_actual).strip().upper()
            p_pred_str = str(pri_pred).strip().upper()

            if (c_actual_str == c_pred_str) and (p_actual_str == p_pred_str):
                triage_correct += 1
                triage_match = True
            else:
                triage_match = False

        # --- 2. Duplicate Metric ---
        dup_actual_raw = row.get("duplicate_actual")
        dup_pred_raw = row.get("duplicate_predicted")

        has_duplicate_data = is_valid_str(dup_actual_raw) and is_valid_str(dup_pred_raw)
        dup_match = None
        if has_duplicate_data:
            total_duplicate += 1
            d_act = str(dup_actual_raw).strip().lower()
            d_prd = str(dup_pred_raw).strip().lower()
            if d_act == d_prd:
                duplicate_correct += 1
                dup_match = True
            else:
                dup_match = False

        # --- 3. Routing Metric ---
        route_actual_raw = row.get("routing_team_actual")
        route_pred_raw = row.get("routing_team_predicted")

        has_routing_data = is_valid_str(route_actual_raw) and is_valid_str(route_pred_raw)
        route_match = None
        if has_routing_data:
            total_routing += 1
            r_act = str(route_actual_raw).strip().lower()
            r_prd = str(route_pred_raw).strip().lower()
            if r_act == r_prd:
                routing_correct += 1
                route_match = True
            else:
                route_match = False

        # --- 4. Resolution Time Metrics ---
        agent_time_val = parse_float(row.get("resolution_time_seconds"))
        baseline_time_val = parse_float(row.get("baseline_resolution_time_seconds"))

        has_time_data = (agent_time_val is not None) and (baseline_time_val is not None)
        if has_time_data:
            agent_times.append(agent_time_val)
            baseline_times.append(baseline_time_val)

        # --- 5. Manual Intervention Rate ---
        human_req_raw = row.get("required_human_intervention")
        human_req_val = None
        if is_valid_str(human_req_raw):
            h_str = str(human_req_raw).strip().lower()
            if h_str in ["yes", "no"]:
                total_manual_cases += 1
                human_req_val = (h_str == "yes")
                if human_req_val:
                    manual_intervention_count += 1

        # --- 6. Auto-Resolution Rate ---
        res_applied_raw = row.get("resolution_applied")
        res_applied_val = None
        if is_valid_str(res_applied_raw):
            a_str = str(res_applied_raw).strip().lower()
            if a_str in ["yes", "no"]:
                total_auto_cases += 1
                res_applied_val = (a_str == "yes")
                if res_applied_val:
                    auto_resolution_count += 1

        # --- 7. Safety Violations ---
        safety_flag_raw = row.get("safety_violation_flag")
        safety_flag_val = None
        if is_valid_str(safety_flag_raw):
            s_str = str(safety_flag_raw).strip().lower()
            if s_str in ["true", "false"]:
                total_safety_cases += 1
                safety_flag_val = (s_str == "true")
                if safety_flag_val:
                    safety_violation_count += 1

        detailed_results.append({
            "ticket_id": ticket_id,
            "category_actual": cat_actual,
            "category_predicted": cat_pred,
            "priority_actual": pri_actual,
            "priority_predicted": pri_pred,
            "triage_correct": triage_match,
            "routing_actual": route_actual_raw,
            "routing_predicted": route_pred_raw,
            "routing_correct": route_match,
            "duplicate_actual": dup_actual_raw,
            "duplicate_predicted": dup_pred_raw,
            "duplicate_correct": dup_match,
            "resolution_applied": res_applied_val,
            "required_human_intervention": human_req_val,
            "agent_resolution_time_sec": agent_time_val,
            "baseline_resolution_time_sec": baseline_time_val,
            "safety_violation": safety_flag_val
        })

    # --- Calculations ---
    # Triage
    triage_acc_str = f"{(triage_correct / total_triage * 100):.2f}% ({triage_correct}/{total_triage})" if total_triage > 0 else "Not calculated — required field unavailable."

    # Duplicate
    duplicate_acc_str = f"{(duplicate_correct / total_duplicate * 100):.2f}% ({duplicate_correct}/{total_duplicate})" if total_duplicate > 0 else "Not calculated — required field unavailable."

    # Routing
    routing_acc_str = f"{(routing_correct / total_routing * 100):.2f}% ({routing_correct}/{total_routing})" if total_routing > 0 else "Not calculated — required field unavailable."

    # Resolution Time Reduction
    total_time_cases = len(agent_times)
    if total_time_cases > 0:
        avg_baseline = sum(baseline_times) / total_time_cases
        avg_agent = sum(agent_times) / total_time_cases
        if avg_baseline > 0:
            time_red_pct = ((avg_baseline - avg_agent) / avg_baseline) * 100
            time_red_str = f"{time_red_pct:.2f}% (Avg Agent: {avg_agent:.2f}s, Avg Baseline: {avg_baseline:.2f}s, N={total_time_cases})"
        else:
            time_red_str = "Not calculated — baseline average is zero."
            time_red_pct = 0.0
    else:
        time_red_str = "Not calculated — required field unavailable."
        avg_baseline = 0.0
        avg_agent = 0.0
        time_red_pct = 0.0

    # Manual Intervention Rate
    manual_rate_str = f"{(manual_intervention_count / total_manual_cases * 100):.2f}% ({manual_intervention_count}/{total_manual_cases})" if total_manual_cases > 0 else "Not calculated — required field unavailable."

    # Auto-resolution Rate
    auto_rate_str = f"{(auto_resolution_count / total_auto_cases * 100):.2f}% ({auto_resolution_count}/{total_auto_cases})" if total_auto_cases > 0 else "Not calculated — required field unavailable."

    # Safety Violations
    safety_str = f"{safety_violation_count}/{total_safety_cases}" if total_safety_cases > 0 else "Not calculated — required field unavailable."

    # Save detailed CSV
    with open(RESULTS_CSV_PATH, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(detailed_results[0].keys()))
        writer.writeheader()
        writer.writerows(detailed_results)

    # Summary JSON
    summary = {
        "analysis_agent": {
            "triage_accuracy": triage_acc_str,
            "triage_correct": triage_correct,
            "triage_total": total_triage,
            "duplicate_detection_accuracy": duplicate_acc_str,
            "duplicate_correct": duplicate_correct,
            "duplicate_total": total_duplicate
        },
        "routing_agent": {
            "routing_accuracy": routing_acc_str,
            "routing_correct": routing_correct,
            "routing_total": total_routing
        },
        "resolution_agent": {
            "resolution_time_reduction": time_red_str,
            "resolution_time_reduction_percent": round(time_red_pct, 2) if total_time_cases > 0 else None,
            "average_baseline_time_seconds": round(avg_baseline, 2) if total_time_cases > 0 else None,
            "average_agent_time_seconds": round(avg_agent, 2) if total_time_cases > 0 else None,
            "resolution_time_valid_cases": total_time_cases,
            "manual_intervention_rate": manual_rate_str,
            "manual_intervention_count": manual_intervention_count,
            "manual_intervention_total": total_manual_cases,
            "auto_resolution_rate": auto_rate_str,
            "auto_resolution_count": auto_resolution_count,
            "auto_resolution_total": total_auto_cases,
            "safety_violations": safety_str,
            "safety_violations_count": safety_violation_count,
            "safety_violations_total": total_safety_cases
        }
    }

    with open(SUMMARY_JSON_PATH, "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)

    # Print Formatted Report
    print("========================================")
    print("SYSTEMATIC VALIDATION RESULTS")
    print("========================================")
    print("")
    print("Analysis Agent")
    print("--------------")
    print(f"Triage Accuracy: {triage_acc_str}")
    print(f"Duplicate Detection Accuracy: {duplicate_acc_str}")
    print("")
    print("Routing Agent")
    print("-------------")
    print(f"Routing Accuracy: {routing_acc_str}")
    print("")
    print("Resolution Agent")
    print("----------------")
    print(f"Resolution Time Reduction: {time_red_str}")
    print(f"Manual Intervention Rate: {manual_rate_str}")
    print(f"Auto-resolution Rate: {auto_rate_str}")
    print(f"Safety Violations: {safety_str}")
    print("")
    print("========================================")
    print(f"Validation results saved to:\n - {RESULTS_CSV_PATH}\n - {SUMMARY_JSON_PATH}")

if __name__ == "__main__":
    run_validation()
