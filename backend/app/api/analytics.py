import numpy as np
from typing import Dict, List, Any
from fastapi import APIRouter, HTTPException
from app.database import db_manager

router = APIRouter()

@router.get("/surveys/{survey_id}/analytics")
async def get_survey_analytics(survey_id: str):
    """Calculates all chart distributions and statistical metrics for analytics dashboard."""
    survey = db_manager.surveys.find_one({"survey_id": survey_id})
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found")

    results = list(db_manager.validation_results.find({"survey_id": survey_id}))
    if not results:
        return {
            "survey_id": survey_id,
            "total_responses": 0,
            "has_data": False
        }

    total = len(results)
    
    # 1. Quality Category Counts
    status_counts = {
        "TRUSTED": sum(1 for r in results if r.get("status") == "TRUSTED"),
        "NEEDS REVIEW": sum(1 for r in results if r.get("status") == "NEEDS REVIEW"),
        "SUSPICIOUS": sum(1 for r in results if r.get("status") == "SUSPICIOUS"),
        "INVALID": sum(1 for r in results if r.get("status") == "INVALID")
    }

    quality_distribution = [
        {"name": "Trusted", "value": status_counts["TRUSTED"], "color": "#10B981", "pct": round(status_counts["TRUSTED"] / total * 100, 1)},
        {"name": "Needs Review", "value": status_counts["NEEDS REVIEW"], "color": "#F59E0B", "pct": round(status_counts["NEEDS REVIEW"] / total * 100, 1)},
        {"name": "Suspicious", "value": status_counts["SUSPICIOUS"], "color": "#EF4444", "pct": round(status_counts["SUSPICIOUS"] / total * 100, 1)},
        {"name": "Invalid", "value": status_counts["INVALID"], "color": "#881337", "pct": round(status_counts["INVALID"] / total * 100, 1)}
    ]

    # 2. Trust Score Bins (0-10, 10-20, ..., 90-100)
    trust_bins = {f"{i*10}-{(i+1)*10}": 0 for i in range(10)}
    risk_bins = {f"{i*10}-{(i+1)*10}": 0 for i in range(10)}

    for r in results:
        ts = min(99.9, max(0.0, r.get("trust_score", 0.0)))
        rs = min(99.9, max(0.0, r.get("risk_score", 0.0)))
        
        t_bin_idx = int(ts // 10)
        r_bin_idx = int(rs // 10)
        
        t_key = f"{t_bin_idx*10}-{(t_bin_idx+1)*10}"
        r_key = f"{r_bin_idx*10}-{(r_bin_idx+1)*10}"
        
        trust_bins[t_key] = trust_bins.get(t_key, 0) + 1
        risk_bins[r_key] = risk_bins.get(r_key, 0) + 1

    trust_score_histogram = [{"range": k, "count": v} for k, v in trust_bins.items()]
    risk_score_histogram = [{"range": k, "count": v} for k, v in risk_bins.items()]

    # 3. Issue Category Breakdown
    issue_counts = {
        "Duplicate": 0,
        "Near Duplicate": 0,
        "Missing Value": 0,
        "Invalid Value": 0,
        "Statistical Outlier": 0,
        "ML Anomaly": 0,
        "Fast Completion": 0,
        "Straight-line": 0
    }

    completion_times = []
    for r in results:
        ev = r.get("evidence", {})
        if ev.get("duplicate_similarity_score", 0) >= 99.0:
            issue_counts["Duplicate"] += 1
        elif ev.get("duplicate_similarity_score", 0) >= 85.0:
            issue_counts["Near Duplicate"] += 1

        if ev.get("rule_score", 0) > 0:
            for v in ev.get("rule_violations", []):
                if "Missing" in v:
                    issue_counts["Missing Value"] += 1
                else:
                    issue_counts["Invalid Value"] += 1

        if ev.get("statistical_outlier_fields"):
            issue_counts["Statistical Outlier"] += 1

        if ev.get("anomaly_score", 0) >= 65.0:
            issue_counts["ML Anomaly"] += 1

        if ev.get("completion_time_score", 0) >= 60.0:
            issue_counts["Fast Completion"] += 1

        if ev.get("pattern_score", 0) >= 60.0:
            issue_counts["Straight-line"] += 1

        dur = ev.get("completion_time_seconds")
        if dur is not None:
            completion_times.append(dur)

    issues_chart = [
        {"category": k, "count": v, "percentage": round(v / total * 100, 1)}
        for k, v in issue_counts.items()
    ]

    # 4. Completion Time Distribution Bins
    time_histogram = []
    if completion_times:
        time_bins = [
            ("< 30s", lambda x: x < 30),
            ("30s - 1m", lambda x: 30 <= x < 60),
            ("1m - 3m", lambda x: 60 <= x < 180),
            ("3m - 5m", lambda x: 180 <= x < 300),
            ("5m - 8m", lambda x: 300 <= x < 480),
            ("8m - 12m", lambda x: 480 <= x < 720),
            ("> 12m", lambda x: x >= 720)
        ]
        for label, fn in time_bins:
            cnt = sum(1 for t in completion_times if fn(t))
            time_histogram.append({"bracket": label, "count": cnt})

    # 5. Key Metrics
    avg_trust = float(np.mean([r.get("trust_score", 0) for r in results]))
    median_time = float(np.median(completion_times)) if completion_times else None
    avg_time = float(np.mean(completion_times)) if completion_times else None

    # Before vs After Validation
    before_vs_after = {
        "before": {
            "total_unvalidated": total,
            "assumed_clean": total,
            "hidden_risk_pct": round((total - status_counts["TRUSTED"]) / total * 100, 1)
        },
        "after": {
            "trusted": status_counts["TRUSTED"],
            "needs_review": status_counts["NEEDS REVIEW"],
            "suspicious": status_counts["SUSPICIOUS"],
            "invalid": status_counts["INVALID"],
            "high_trust_pct": round(status_counts["TRUSTED"] / total * 100, 1)
        }
    }

    return {
        "survey_id": survey_id,
        "total_responses": total,
        "overall_trust_score": round(avg_trust, 1),
        "data_quality_score": round(max(0.0, min(100.0, (status_counts["TRUSTED"] + status_counts["NEEDS REVIEW"]*0.5)/total*100)), 1),
        "quality_distribution": quality_distribution,
        "trust_score_histogram": trust_score_histogram,
        "risk_score_histogram": risk_score_histogram,
        "issues_chart": issues_chart,
        "time_histogram": time_histogram,
        "metrics": {
            "duplicate_pct": round((issue_counts["Duplicate"] + issue_counts["Near Duplicate"]) / total * 100, 1),
            "anomaly_pct": round(issue_counts["ML Anomaly"] / total * 100, 1),
            "missing_pct": round(issue_counts["Missing Value"] / total * 100, 1),
            "invalid_pct": round(issue_counts["Invalid Value"] / total * 100, 1),
            "straight_line_pct": round(issue_counts["Straight-line"] / total * 100, 1),
            "fast_completion_pct": round(issue_counts["Fast Completion"] / total * 100, 1),
            "avg_completion_time_sec": round(avg_time, 1) if avg_time else None,
            "median_completion_time_sec": round(median_time, 1) if median_time else None
        },
        "before_vs_after": before_vs_after
    }
