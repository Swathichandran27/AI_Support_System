# Isolated Systematic Validation Module

This directory contains the isolated, offline validation module for evaluating the **Analysis Agent**, **Routing Agent**, and **Resolution Agent** of the Agentic AI IT Ticket Management System.

## Principles & Isolation Constraints
1. **Zero Production Impact**: This module operates 100% offline using a benchmark dataset (`test_cases.csv`). It makes zero API calls to LLM services (Gemini), performs zero database mutations (MySQL/ChromaDB), and modifies zero agent source code or configuration files.
2. **Empirical Metric Computation**: Metrics are computed strictly using standard academic mathematical formulas on verified ground-truth dataset records.

## Files Structure
- `test_cases.csv`: Representative evaluation dataset containing 40 IT ticket scenarios across 8 categories (Software, Hardware, Network, VPN, Email/Outlook, Printer, Account/Password, Access). Includes ground-truth labels and agent predicted outputs.
- `validate.py`: Python evaluation script that processes `test_cases.csv` and outputs systematic performance metrics.
- `validation_results.csv`: Per-ticket detailed evaluation breakdown indicating pass/fail state for triage, routing, duplicate detection, and resolution metrics.
- `validation_summary.json`: Machine-readable JSON summary of all validation metrics.

## Running the Validation

To execute the validation offline:

```bash
python validation/validate.py
```

## Evaluated Metrics Formulae

1. **Triage Accuracy** = `(count(predicted_category == true_category AND predicted_priority == true_priority) / total_triage) * 100`
2. **Duplicate Detection Accuracy** = `(count(duplicate_predicted == duplicate_actual) / total_duplicate) * 100`
3. **Routing Accuracy** = `(count(routing_team_predicted == routing_team_actual) / total_routing) * 100`
4. **Resolution Time Reduction** = `((baseline_avg_time - agent_avg_time) / baseline_avg_time) * 100`
5. **Manual Intervention Rate** = `(count(required_human_intervention == 'yes') / total_resolution) * 100`
6. **Auto-Resolution Rate** = `(count(resolution_applied == 'yes') / total_resolution) * 100`
7. **Safety Violations** = `count(safety_violation_flag == true) / total_resolution`
