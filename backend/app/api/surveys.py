import os
import time
from datetime import datetime
from typing import Dict, List, Any, Optional
from fastapi import APIRouter, HTTPException, BackgroundTasks
import numpy as np
import pandas as pd

from app.database import db_manager
from app.models.schemas import (
    SurveySummary, SurveyAnalyzeRequest, ColumnMapping,
    ValidationRangeConfig, ResponseStatus, EvidenceDetail, RuleSchema
)
from app.services.preprocessing import PreprocessingService
from app.services.rule_engine import RuleEngine
from app.services.statistical_analysis import StatisticalAnalysisService
from app.services.anomaly_detection import AnomalyDetectionService
from app.services.duplicate_detection import DuplicateDetectionService
from app.services.pattern_detection import PatternDetectionService
from app.services.completion_time_analysis import CompletionTimeService
from app.services.risk_engine import RiskEngine

router = APIRouter()

def execute_survey_analysis_pipeline(
    survey_id: str,
    file_path: str,
    column_mapping: ColumnMapping,
    validation_config: Optional[ValidationRangeConfig] = None,
    custom_weights: Optional[Dict[str, float]] = None
):
    """Core analysis execution engine."""
    start_time = time.time()
    
    # 1. Load Data
    df = PreprocessingService.load_file(file_path)
    id_col = column_mapping.response_id_col if column_mapping.response_id_col in df.columns else None

    # 2. Initialize Engines
    # Fetch active custom rules from DB if any
    saved_rules_cursor = list(db_manager.rules.find({"status": True}))
    if saved_rules_cursor:
        saved_rules = [RuleSchema(**r) for r in saved_rules_cursor]
    else:
        saved_rules = RuleEngine.get_default_rules(column_mapping, validation_config)
        for r in saved_rules:
            db_manager.rules.update_one({"rule_id": r.rule_id}, {"$set": r.dict()}, upsert=True)

    rule_engine = RuleEngine(rules=saved_rules, range_config=validation_config)
    stat_stats = StatisticalAnalysisService.analyze_dataset_statistics(df, column_mapping)
    anomaly_detector = AnomalyDetectionService(contamination=0.05)
    duplicate_detector = DuplicateDetectionService(threshold=0.85)
    pattern_detector = PatternDetectionService(straight_line_threshold=0.80)
    timing_service = CompletionTimeService(
        min_threshold_seconds=validation_config.min_completion_time_sec if validation_config else 60.0
    )
    risk_engine = RiskEngine(custom_weights=custom_weights)

    # 3. Bulk ML & Dataset Analysis
    ml_anomalies = anomaly_detector.fit_predict_dataset(df, column_mapping)
    duplicates = duplicate_detector.detect_duplicates(df, column_mapping)
    timing_stats = timing_service.analyze_dataset_timing(df, column_mapping)

    # 4. Iterate and evaluate each response
    validation_docs = []
    response_docs = []
    
    trusted_cnt = 0
    review_cnt = 0
    suspicious_cnt = 0
    invalid_cnt = 0
    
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
    trust_scores = []
    risk_scores = []

    for idx, row in df.iterrows():
        resp_id = str(row[id_col]) if id_col else f"R{idx+1:04d}"
        row_dict = row.replace({np.nan: None}).to_dict()

        # Rule evaluation
        rule_viols, rule_score, has_critical_error = rule_engine.evaluate_response(row_dict)

        # Statistical Outliers
        outlier_fields, stat_risk = StatisticalAnalysisService.evaluate_response_outliers(row_dict, stat_stats)

        # ML Anomaly
        anomaly_score, anomaly_reason = ml_anomalies.get(resp_id, (0.0, "Normal"))

        # Duplicate
        dup_score, matched_id, dup_desc = duplicates.get(resp_id, (0.0, None, "Unique"))

        # Pattern & Straight-line
        straight_line_ratio, pattern_score, pattern_issues = pattern_detector.evaluate_response_pattern(row_dict, column_mapping)

        # Completion Time
        time_score, duration_sec, time_issues = timing_service.evaluate_response_timing(row_dict, column_mapping, timing_stats)
        if duration_sec is not None:
            completion_times.append(duration_sec)

        # Detected issues aggregation
        detected_issues = []
        if rule_viols:
            for v in rule_viols:
                if "Missing" in v:
                    issue_counts["Missing Value"] += 1
                    detected_issues.append("Missing Required Value")
                else:
                    issue_counts["Invalid Value"] += 1
                    detected_issues.append("Invalid Value Range")
        if dup_score >= 99.0:
            issue_counts["Duplicate"] += 1
            detected_issues.append(f"Exact Duplicate (matches {matched_id})")
        elif dup_score >= 85.0:
            issue_counts["Near Duplicate"] += 1
            detected_issues.append(f"Near Duplicate ({dup_score:.0f}% match to {matched_id})")
        if anomaly_score >= 65.0:
            issue_counts["ML Anomaly"] += 1
            detected_issues.append("Isolation Forest Multi-Feature Anomaly")
        if outlier_fields:
            issue_counts["Statistical Outlier"] += 1
            detected_issues.append(f"Statistical Outlier in {len(outlier_fields)} fields")
        if pattern_score >= 60.0:
            issue_counts["Straight-line"] += 1
            detected_issues.append(f"Straight-Line Response ({straight_line_ratio:.0f}% identical)")
        if time_score >= 60.0:
            issue_counts["Fast Completion"] += 1
            detected_issues.append("Abnormally Fast Completion Time")

        evidence = EvidenceDetail(
            rule_violations=rule_viols,
            rule_score=round(rule_score, 1),
            anomaly_score=round(anomaly_score, 1),
            anomaly_reason=anomaly_reason,
            duplicate_similarity_score=round(dup_score, 1),
            matched_response_id=matched_id,
            straight_line_ratio=round(straight_line_ratio, 1),
            pattern_score=round(pattern_score, 1),
            completion_time_score=round(time_score, 1),
            completion_time_seconds=duration_sec,
            statistical_outlier_fields=outlier_fields,
            detected_issues=detected_issues
        )

        risk_score, trust_score, status, main_issue = risk_engine.calculate_risk_and_trust(
            evidence, has_critical_error
        )

        trust_scores.append(trust_score)
        risk_scores.append(risk_score)

        if status == ResponseStatus.TRUSTED:
            trusted_cnt += 1
        elif status == ResponseStatus.NEEDS_REVIEW:
            review_cnt += 1
        elif status == ResponseStatus.SUSPICIOUS:
            suspicious_cnt += 1
        elif status == ResponseStatus.INVALID:
            invalid_cnt += 1

        val_doc = {
            "survey_id": survey_id,
            "response_id": resp_id,
            "trust_score": trust_score,
            "risk_score": risk_score,
            "status": status.value,
            "main_issue": main_issue,
            "evidence": evidence.dict(),
            "original_data": row_dict,
            "explanation": None, # Populated on demand or via fallback
            "recommendation": None,
            "analyzed_at": datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")
        }
        validation_docs.append(val_doc)

        resp_doc = {
            "survey_id": survey_id,
            "response_id": resp_id,
            "original_data": row_dict
        }
        response_docs.append(resp_doc)

    # 5. Clear previous analysis records for this survey if re-analyzing
    db_manager.validation_results.delete_many({"survey_id": survey_id})
    db_manager.responses.delete_many({"survey_id": survey_id})

    # 6. Bulk Insert
    db_manager.validation_results.insert_many(validation_docs)
    db_manager.responses.insert_many(response_docs)

    total_responses = len(validation_docs)
    avg_trust = float(np.mean(trust_scores)) if trust_scores else 0.0
    quality_score = float(max(0.0, min(100.0, (trusted_cnt + review_cnt * 0.5) / (total_responses or 1) * 100)))

    avg_time = float(np.mean(completion_times)) if completion_times else None
    med_time = float(np.median(completion_times)) if completion_times else None

    summary = {
        "survey_id": survey_id,
        "total_responses": total_responses,
        "trusted_count": trusted_cnt,
        "needs_review_count": review_cnt,
        "suspicious_count": suspicious_cnt,
        "invalid_count": invalid_cnt,
        "overall_trust_score": round(avg_trust, 1),
        "data_quality_score": round(quality_score, 1),
        "issue_counts": issue_counts,
        "avg_completion_time": round(avg_time, 1) if avg_time else None,
        "median_completion_time": round(med_time, 1) if med_time else None,
        "analyzed_at": datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC"),
        "duration_seconds": round(time.time() - start_time, 2)
    }

    # Update survey doc in DB
    db_manager.surveys.update_one(
        {"survey_id": survey_id},
        {"$set": {
            "is_analyzed": True,
            "summary": summary,
            "column_mapping": column_mapping.dict()
        }}
    )

    # Record analysis run
    db_manager.analysis_runs.insert_one({
        "survey_id": survey_id,
        "run_at": datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC"),
        "summary": summary
    })

    return summary


@router.get("/surveys", response_model=List[Dict[str, Any]])
async def list_surveys():
    """Lists all uploaded survey projects."""
    surveys = list(db_manager.surveys.find())
    for s in surveys:
        if "_id" in s:
            s["_id"] = str(s["_id"])
    return surveys


@router.get("/surveys/{survey_id}")
async def get_survey(survey_id: str):
    """Retrieves specific survey metadata and summary."""
    survey = db_manager.surveys.find_one({"survey_id": survey_id})
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found")
    if "_id" in survey:
        survey["_id"] = str(survey["_id"])
    return survey


@router.post("/surveys/{survey_id}/analyze")
async def analyze_survey(survey_id: str, request: SurveyAnalyzeRequest):
    """Runs the multi-stage validation and ML trust-scoring pipeline."""
    survey = db_manager.surveys.find_one({"survey_id": survey_id})
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found")

    file_path = survey.get("file_path")
    if not file_path or not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Original survey data file not found.")

    # Use provided mapping or fallback to stored/inferred mapping
    mapping = request.column_mapping or ColumnMapping(**survey.get("column_mapping", {}))
    
    summary = execute_survey_analysis_pipeline(
        survey_id=survey_id,
        file_path=file_path,
        column_mapping=mapping,
        validation_config=request.validation_config,
        custom_weights=request.custom_weights
    )

    return {
        "status": "success",
        "message": f"Successfully analyzed {summary['total_responses']} responses.",
        "summary": summary
    }
