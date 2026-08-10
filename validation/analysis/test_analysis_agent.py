import os
import sys
import json
import csv
import time
from typing import Dict, List, Any

# Ensure imports from ai-service can be resolved dynamically
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
VALIDATION_DIR = os.path.dirname(SCRIPT_DIR)  # validation/
PROJECT_ROOT = os.path.dirname(VALIDATION_DIR)  # AI_Support_System/
AI_SERVICE_DIR = os.path.join(PROJECT_ROOT, "ai-service")

if AI_SERVICE_DIR not in sys.path:
    sys.path.insert(0, AI_SERVICE_DIR)

# Load environment variables from ai-service/.env with override=True
from dotenv import load_dotenv
env_path = os.path.join(AI_SERVICE_DIR, ".env")
if os.path.exists(env_path):
    load_dotenv(env_path, override=True)

from services.classification_service import ClassificationService

REQUEST_DELAY_SECONDS = 13  # Set delay to 13s to stay safely under Gemini 5 RPM limit


def compute_multiclass_metrics(expected_list: List[str], predicted_list: List[str]):
    """
    Computes Accuracy, Macro Precision, Macro Recall, and Macro F1 Score.
    Handles classes gracefully without divide-by-zero warnings.
    Macro average is calculated across all unique classes present in expected values.
    """
    total = len(expected_list)
    if total == 0:
        return 0.0, 0.0, 0.0, 0.0

    correct = sum(1 for e, p in zip(expected_list, predicted_list) if e == p)
    accuracy = correct / total

    unique_classes = sorted(list(set(expected_list)))

    precisions = []
    recalls = []
    f1s = []

    for cls in unique_classes:
        tp = sum(1 for e, p in zip(expected_list, predicted_list) if e == cls and p == cls)
        fp = sum(1 for e, p in zip(expected_list, predicted_list) if e != cls and p == cls)
        fn = sum(1 for e, p in zip(expected_list, predicted_list) if e == cls and p != cls)

        precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
        recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
        f1 = (2 * precision * recall) / (precision + recall) if (precision + recall) > 0 else 0.0

        precisions.append(precision)
        recalls.append(recall)
        f1s.append(f1)

    macro_precision = sum(precisions) / len(unique_classes) if unique_classes else 0.0
    macro_recall = sum(recalls) / len(unique_classes) if unique_classes else 0.0
    macro_f1 = sum(f1s) / len(unique_classes) if unique_classes else 0.0

    return accuracy, macro_precision, macro_recall, macro_f1


def main():
    print("========================================")
    print("ANALYSIS AGENT VALIDATION")
    print("========================================")
    print()

    dataset_path = os.path.join(SCRIPT_DIR, "analysis_evaluation.json")
    if not os.path.exists(dataset_path):
        print(f"Error: Dataset file not found at {dataset_path}")
        sys.exit(1)

    with open(dataset_path, "r", encoding="utf-8") as f:
        test_cases = json.load(f)

    classification_service = ClassificationService()
    test_results: List[Dict[str, Any]] = []

    total_test_cases = len(test_cases)
    successful_cases = 0
    api_errors = 0

    for idx, tc in enumerate(test_cases, start=1):
        title = tc["title"]
        description = tc["description"]
        expected_cat = tc["expected_category"]
        expected_subcat = tc["expected_subcategory"]
        expected_prio = tc["expected_priority"]

        print(f"Test {idx}/{total_test_cases}")
        print(f"Ticket: {title}")
        print(f"Expected Category: {expected_cat}")

        result = None
        is_api_error = False

        # Live Gemini call with at most 1 controlled retry if rate-limited / error occurs
        for attempt in range(2):
            try:
                res = classification_service.classify_ticket(title, description)
                reasoning = res.get("reasoning", "") if res else ""

                # If heuristic fallback was returned because Gemini API failed or hit rate limit:
                if reasoning.startswith("Heuristic match:"):
                    if attempt == 0:
                        print("[Notice] Gemini API limit or error encountered. Waiting 15s before controlled retry...")
                        time.sleep(15)
                        continue
                    else:
                        is_api_error = True
                        break
                else:
                    result = res
                    break
            except Exception as exc:
                if attempt == 0:
                    time.sleep(15)
                else:
                    is_api_error = True
                    break

        if is_api_error or result is None or not isinstance(result, dict):
            api_errors += 1
            print("Status: API_ERROR")
            test_results.append({
                "test_id": tc["test_id"],
                "title": title,
                "expected_category": expected_cat,
                "predicted_category": "N/A",
                "category_correct": False,
                "expected_subcategory": expected_subcat,
                "predicted_subcategory": "N/A",
                "subcategory_exact_match": False,
                "expected_priority": expected_prio,
                "predicted_priority": "N/A",
                "priority_correct": False,
                "confidence": 0.0,
                "needs_human_review": True,
                "reasoning": "API_ERROR: Gemini call failed or rate limited",
                "status": "API_ERROR"
            })
        else:
            successful_cases += 1
            pred_cat = result.get("category", "OTHER")
            pred_subcat = result.get("subcategory", "")
            pred_prio = result.get("priority", "MEDIUM")
            confidence = result.get("confidence", 0.0)
            needs_human_review = result.get("needs_human_review", False)
            reasoning = result.get("reasoning", "")

            cat_correct = (pred_cat.upper() == expected_cat.upper())
            prio_correct = (pred_prio.upper() == expected_prio.upper())
            subcat_exact = (pred_subcat.strip().lower() == expected_subcat.strip().lower())

            status = "PASS" if (cat_correct and prio_correct) else "FAIL"

            print(f"Predicted Category: {pred_cat}")
            print(f"Expected Priority: {expected_prio}")
            print(f"Predicted Priority: {pred_prio}")
            print(f"Confidence: {confidence}")
            print(f"Category: {'PASS' if cat_correct else 'FAIL'}")
            print(f"Priority: {'PASS' if prio_correct else 'FAIL'}")

            test_results.append({
                "test_id": tc["test_id"],
                "title": title,
                "expected_category": expected_cat,
                "predicted_category": pred_cat,
                "category_correct": cat_correct,
                "expected_subcategory": expected_subcat,
                "predicted_subcategory": pred_subcat,
                "subcategory_exact_match": subcat_exact,
                "expected_priority": expected_prio,
                "predicted_priority": pred_prio,
                "priority_correct": prio_correct,
                "confidence": confidence,
                "needs_human_review": needs_human_review,
                "reasoning": reasoning,
                "status": status
            })

        print("-" * 40)

        # Rate limit safety delay between sequential tests
        if idx < total_test_cases:
            time.sleep(REQUEST_DELAY_SECONDS)

    # Filter successful cases for metric calculations
    valid_results = [r for r in test_results if r["status"] != "API_ERROR"]

    if valid_results:
        exp_cats = [r["expected_category"] for r in valid_results]
        pred_cats = [r["predicted_category"] for r in valid_results]
        cat_acc, cat_prec, cat_rec, cat_f1 = compute_multiclass_metrics(exp_cats, pred_cats)

        exp_prios = [r["expected_priority"] for r in valid_results]
        pred_prios = [r["predicted_priority"] for r in valid_results]
        prio_acc, prio_prec, prio_rec, prio_f1 = compute_multiclass_metrics(exp_prios, pred_prios)

        subcat_exact_acc = sum(1 for r in valid_results if r["subcategory_exact_match"]) / len(valid_results)
    else:
        cat_acc = cat_prec = cat_rec = cat_f1 = 0.0
        prio_acc = prio_prec = prio_rec = prio_f1 = 0.0
        subcat_exact_acc = 0.0

    print()
    print("========================================")
    print("FINAL RESULTS")
    print("========================================")
    print(f"Total Test Cases       : {total_test_cases}")
    print(f"Successful Cases       : {successful_cases}")
    print(f"API Errors             : {api_errors}")
    print()
    print(f"Category Accuracy      : {cat_acc * 100:.1f}%")
    print(f"Category Precision     : {cat_prec * 100:.1f}%")
    print(f"Category Recall        : {cat_rec * 100:.1f}%")
    print(f"Category F1 Score      : {cat_f1 * 100:.1f}%")
    print()
    print(f"Priority Accuracy      : {prio_acc * 100:.1f}%")
    print(f"Priority Precision     : {prio_prec * 100:.1f}%")
    print(f"Priority Recall        : {prio_rec * 100:.1f}%")
    print(f"Priority F1 Score      : {prio_f1 * 100:.1f}%")
    print()
    print(f"Subcategory Exact Match: {subcat_exact_acc * 100:.1f}%")
    print()

    # Save results directory automatically
    results_dir = os.path.join(SCRIPT_DIR, "results")
    os.makedirs(results_dir, exist_ok=True)

    json_path = os.path.join(results_dir, "results.json")
    csv_path = os.path.join(results_dir, "results.csv")

    summary_payload = {
        "evaluation_summary": {
            "total_test_cases": total_test_cases,
            "successful_cases": successful_cases,
            "api_errors": api_errors,
            "category_accuracy": round(cat_acc, 4),
            "category_precision_macro": round(cat_prec, 4),
            "category_recall_macro": round(cat_rec, 4),
            "category_f1_macro": round(cat_f1, 4),
            "priority_accuracy": round(prio_acc, 4),
            "priority_precision_macro": round(prio_prec, 4),
            "priority_recall_macro": round(prio_rec, 4),
            "priority_f1_macro": round(prio_f1, 4),
            "subcategory_exact_match_accuracy": round(subcat_exact_acc, 4)
        },
        "test_results": test_results
    }

    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(summary_payload, f, indent=4)

    fieldnames = [
        "test_id", "title", "expected_category", "predicted_category",
        "category_correct", "expected_subcategory", "predicted_subcategory",
        "subcategory_exact_match", "expected_priority", "predicted_priority",
        "priority_correct", "confidence", "needs_human_review", "status", "reasoning"
    ]

    with open(csv_path, "w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for res in test_results:
            writer.writerow(res)

    print("Results saved to:")
    print(os.path.relpath(json_path, PROJECT_ROOT).replace("\\", "/"))
    print(os.path.relpath(csv_path, PROJECT_ROOT).replace("\\", "/"))


if __name__ == "__main__":
    main()
