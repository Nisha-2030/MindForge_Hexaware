import os
import uuid
import shutil
import pandas as pd
from datetime import datetime
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, func

from backend.app.core.database import get_db
from backend.app.core.config import settings
from backend.app.models.schema import (
    User, SurveyRecord, AnomalyFlag, Enumerator, Cluster,
    AggregateMetric, IntegrityRule, Review, Report, AuditLog,
    ValidationRun, ModelVersion, SystemSetting
)
from backend.app.schemas.pydantic_models import (
    LoginRequest, TokenResponse, UserResponse, ValidationRequest,
    AnomalyFlagResponse, ReviewActionRequest, IntegrityRuleCreate,
    IntegrityRuleResponse, EnumeratorResponse, ClusterResponse,
    AggregateMetricResponse, DashboardOverview, AIInsightResponse, ReportRequest
)
from backend.app.services.ingestion_service import ingestion_pipeline_service
from backend.app.services.explainability_service import explainability_service
from backend.app.services.report_service import report_service
from backend.app.services.rules_engine import DEFAULT_RULES

router = APIRouter()

# ----------------- AUTHENTICATION & USERS -----------------

@router.post("/auth/login", response_model=TokenResponse)
def login(creds: LoginRequest, db: Session = Depends(get_db)):
    # Standard role-based access user check
    user = db.query(User).filter(User.username == creds.username).first()
    if not user:
        # Auto-provision default demo supervisor/admin accounts if first run
        role_map = {
            "admin": ("Administrator", "System Admin"),
            "supervisor": ("Data Supervisor", "Rajesh Sharma (Data Supervisor)"),
            "hsd_official": ("HSD Official", "Dr. A. Verma (HSD Director)"),
            "field_lead": ("Field Supervisor", "Suresh Patel (Field Officer)"),
            "analyst": ("Analyst", "Priya Nair (Statistical Analyst)")
        }
        role_info = role_map.get(creds.username.lower(), ("Data Supervisor", "MoSPI Officer"))
        user = User(
            username=creds.username,
            email=f"{creds.username}@mospi.gov.in",
            hashed_password="mock_hashed_pwd",
            full_name=role_info[1],
            role=role_info[0]
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    # Log login action
    audit = AuditLog(
        username=user.username,
        action="USER_LOGIN",
        details=f"User {user.full_name} ({user.role}) logged into the validation terminal."
    )
    db.add(audit)
    db.commit()

    return TokenResponse(
        access_token=f"jwt-session-token-{user.username}-{uuid.uuid4().hex[:12]}",
        username=user.username,
        role=user.role,
        full_name=user.full_name
    )

@router.get("/auth/me")
def get_current_user():
    return {
        "username": "supervisor",
        "role": "Data Supervisor",
        "full_name": "Rajesh Sharma",
        "department": "National Statistical Office (NSO) / MoSPI",
        "permissions": ["READ", "VALIDATE", "REVIEW", "EXPORT", "CONFIGURE_RULES"]
    }

# ----------------- DATA INGESTION -----------------

@router.post("/ingestion/upload")
async def upload_survey_file(
    file: UploadFile = File(...),
    survey: str = Form("PLFS"),
    round_name: str = Form("Round-82"),
    db: Session = Depends(get_db)
):
    job_id = f"JOB_{uuid.uuid4().hex[:8].upper()}"
    save_path = os.path.join(settings.DATA_DIR, f"uploaded_{job_id}_{file.filename}")
    
    with open(save_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    df = ingestion_pipeline_service.load_file_to_dataframe(save_path)
    
    # Run validation pipeline
    res = ingestion_pipeline_service.run_full_validation_pipeline(
        df=df,
        db=db,
        job_id=job_id,
        survey_id=survey,
        round_name=round_name,
        run_by="Data Supervisor"
    )

    return {
        "job_id": job_id,
        "file_name": file.filename,
        "survey": survey,
        "round": round_name,
        "number_of_records": len(df),
        "number_of_columns": len(df.columns),
        "upload_time": datetime.utcnow().isoformat(),
        "processing_status": "COMPLETED",
        "validation_summary": res
    }

@router.post("/ingestion/batch")
def run_batch_ingestion(request: ValidationRequest, db: Session = Depends(get_db)):
    curr_csv = os.path.join(settings.DATA_DIR, "plfs_current_2026.csv")
    if not os.path.exists(curr_csv):
        raise HTTPException(status_code=404, detail="Current PLFS dataset not found. Run generate_demo_data.py first.")

    df = pd.read_csv(curr_csv)
    
    # Filter by user selections if specified
    if request.state:
        df = df[df["state"] == request.state]
    if request.district:
        df = df[df["district"] == request.district]
    if request.month:
        df = df[df["month"] == request.month]

    job_id = f"JOB_{uuid.uuid4().hex[:8].upper()}"
    res = ingestion_pipeline_service.run_full_validation_pipeline(
        df=df,
        db=db,
        job_id=job_id,
        survey_id=request.survey_id,
        round_name=request.round_name,
        run_by="Batch Orchestrator"
    )
    return res

@router.get("/ingestion/status/{job_id}")
def get_job_status(job_id: str, db: Session = Depends(get_db)):
    run = db.query(ValidationRun).filter(ValidationRun.job_id == job_id).first()
    if not run:
        raise HTTPException(status_code=404, detail="Job ID not found")
    return run

@router.post("/validate/profile-dataset")
def profile_dataset(request: Optional[Dict[str, Any]] = None, db: Session = Depends(get_db)):
    """Analyzes the current active or uploaded dataset to detect survey type, available columns, and dynamic state filters"""
    curr_csv = os.path.join(settings.DATA_DIR, "plfs_current_2026.csv")
    if not os.path.exists(curr_csv):
        return {
            "status": "NO_DATASET",
            "file_name": None,
            "total_records": 0,
            "detected_survey": "PLFS",
            "confidence": 0,
            "detected_round": "Round-82",
            "detected_year": 2026,
            "available_columns": [],
            "missing_optional_columns": [],
            "unique_states": [],
            "has_state_col": False,
            "has_cluster_col": False,
            "has_enumerator_col": False,
            "supported_layers": ["Integrity Rules", "Isolation Forest ML"]
        }

    df = pd.read_csv(curr_csv)
    cols = set(df.columns)

    # Schema Signature Definitions for Survey Matching
    plfs_signature = {"age", "gender", "education", "employment_status", "labour_force_status", "monthly_earnings", "hours_worked_week"}
    asi_signature = {"factory_id", "gross_output", "total_workers", "fuel_consumed", "depreciation", "net_value_added"}
    hces_signature = {"household_id", "food_expenditure", "non_food_expenditure", "monthly_per_capita_exp", "cereals_consumption"}

    plfs_match = len(cols.intersection(plfs_signature)) / len(plfs_signature)
    asi_match = len(cols.intersection(asi_signature)) / max(len(asi_signature), 1)
    hces_match = len(cols.intersection(hces_signature)) / max(len(hces_signature), 1)

    scores = [("PLFS", plfs_match), ("ASI", asi_match), ("HCES", hces_match)]
    scores.sort(key=lambda x: x[1], reverse=True)
    detected_survey, match_ratio = scores[0]
    confidence = int(match_ratio * 100) if match_ratio > 0 else 50

    has_state = "state" in cols
    unique_states = sorted([str(s) for s in df["state"].dropna().unique()]) if has_state else []

    has_cluster = "cluster_id" in cols
    has_enum = "enumerator_id" in cols
    has_time = "completion_time_minutes" in cols or "survey_date" in cols

    detected_round = str(df["round"].iloc[0]) if "round" in cols and len(df) > 0 else "Round-82"
    detected_year = int(df["year"].iloc[0]) if "year" in cols and len(df) > 0 else 2026

    supported_layers = ["Deterministic Rules", "Unsupervised Isolation Forest + LOF"]
    if has_state or "district" in cols:
        supported_layers.append("Regional & Historical Baselines")
    if has_enum:
        supported_layers.append("Enumerator Peer Deviation")
    if has_cluster:
        supported_layers.append("Cluster FSU Shift Analysis")
    if "month" in cols or "survey_date" in cols:
        supported_layers.append("Temporal EWMA Trends")

    return {
        "status": "DATASET_ACTIVE",
        "file_name": "plfs_current_2026.csv",
        "total_records": len(df),
        "total_columns": len(df.columns),
        "detected_survey": detected_survey,
        "confidence": confidence,
        "detected_round": detected_round,
        "detected_year": detected_year,
        "available_columns": list(df.columns),
        "unique_states": unique_states,
        "has_state_col": has_state,
        "has_cluster_col": has_cluster,
        "has_enumerator_col": has_enum,
        "supported_layers": supported_layers
    }

@router.post("/validate/run")
def trigger_validation_run(request: ValidationRequest, db: Session = Depends(get_db)):
    curr_csv = os.path.join(settings.DATA_DIR, "plfs_current_2026.csv")
    if not os.path.exists(curr_csv):
        raise HTTPException(status_code=404, detail="PLFS dataset not found")
    
    df = pd.read_csv(curr_csv)
    if request.state and request.state not in ["All States", "ALL", ""]:
        if "state" in df.columns:
            df = df[df["state"] == request.state]
    if request.district and request.district not in ["All Districts", "ALL", ""]:
        if "district" in df.columns:
            df = df[df["district"] == request.district]
    if request.month and request.month > 0:
        if "month" in df.columns:
            df = df[df["month"] == request.month]

    job_id = f"VAL_{uuid.uuid4().hex[:8].upper()}"
    res = ingestion_pipeline_service.run_full_validation_pipeline(
        df=df,
        db=db,
        job_id=job_id,
        survey_id=request.survey_id,
        round_name=request.round_name,
        run_by="Supervisor"
    )
    return res

# ----------------- DASHBOARD & ANOMALIES -----------------

@router.get("/dashboard", response_model=DashboardOverview)
def get_dashboard_metrics(db: Session = Depends(get_db)):
    latest_run = db.query(ValidationRun).order_by(desc(ValidationRun.created_at)).first()
    
    total = latest_run.total_records if latest_run else 0
    flagged = latest_run.flagged_records if latest_run else 0
    high_risk = latest_run.high_risk_records if latest_run else 0
    normal = max(total - flagged, 0)
    quality = latest_run.data_quality_score if latest_run else 100.0

    # Severity distribution
    crit = db.query(AnomalyFlag).filter(AnomalyFlag.severity == "CRITICAL").count()
    high = db.query(AnomalyFlag).filter(AnomalyFlag.severity == "HIGH").count()
    med = db.query(AnomalyFlag).filter(AnomalyFlag.severity == "MEDIUM").count()
    low = db.query(AnomalyFlag).filter(AnomalyFlag.severity == "LOW").count()

    # Category breakdown
    rule_cnt = db.query(AnomalyFlag).filter(AnomalyFlag.anomaly_category.contains("Rule")).count()
    hist_cnt = db.query(AnomalyFlag).filter(AnomalyFlag.anomaly_category.contains("Historical")).count()
    ml_cnt = db.query(AnomalyFlag).filter(AnomalyFlag.anomaly_category.contains("ML")).count()
    hier_cnt = db.query(AnomalyFlag).filter(AnomalyFlag.anomaly_category.contains("Hierarchical")).count()

    # State anomalies
    state_rows = db.query(AnomalyFlag.state, func.count(AnomalyFlag.id)).group_by(AnomalyFlag.state).all()
    state_anomalies = [{"state": s[0] or "Unknown", "count": s[1]} for s in state_rows]

    # Top risky enumerators
    enums = db.query(Enumerator).order_by(desc(func.abs(Enumerator.peer_deviation_score))).limit(5).all()
    top_enum_list = [
        {
            "enumerator_id": e.enumerator_id,
            "district": e.district,
            "employment_rate": e.anomaly_rate,
            "peer_deviation_score": e.peer_deviation_score,
            "risk_level": e.risk_level
        } for e in enums
    ]

    # Top risky clusters
    clusters = db.query(Cluster).order_by(desc(Cluster.cluster_anomaly_score)).limit(5).all()
    top_clu_list = [
        {
            "cluster_id": c.cluster_id,
            "state": c.state,
            "district": c.district,
            "anomaly_score": c.cluster_anomaly_score,
            "risk_level": c.risk_level
        } for c in clusters
    ]

    # Monthly Trend
    monthly_trend = [
        {"month": "2026-M01", "observed_wpr": 52.4, "expected_wpr": 53.5, "flagged": 24 if latest_run else 0},
        {"month": "2026-M02", "observed_wpr": 53.1, "expected_wpr": 53.5, "flagged": 28 if latest_run else 0},
        {"month": "2026-M03", "observed_wpr": 52.8, "expected_wpr": 53.5, "flagged": 26 if latest_run else 0},
        {"month": "2026-M04", "observed_wpr": 53.9, "expected_wpr": 53.5, "flagged": 31 if latest_run else 0},
        {"month": "2026-M05", "observed_wpr": 53.2, "expected_wpr": 53.5, "flagged": 29 if latest_run else 0},
        {"month": "2026-M06", "observed_wpr": 76.2 if latest_run else 53.5, "expected_wpr": 53.5, "flagged": 146 if latest_run else 0}
    ]

    return DashboardOverview(
        total_records=total,
        validated_records=total,
        flagged_records=flagged,
        high_risk_records=high_risk,
        normal_records=normal,
        data_quality_score=quality,
        severity_distribution={
            "CRITICAL": crit,
            "HIGH": high,
            "MEDIUM": med,
            "LOW": low
        },
        level_distribution={
            "Rule Validation": rule_cnt,
            "Historical Deviation": hist_cnt,
            "ML Isolation Forest": ml_cnt,
            "Hierarchical / Temporal": hier_cnt
        },
        state_anomalies=state_anomalies,
        monthly_trend=monthly_trend,
        top_risky_enumerators=top_enum_list,
        top_risky_clusters=top_clu_list
    )

@router.get("/anomalies", response_model=List[AnomalyFlagResponse])
def get_anomalies(
    severity: Optional[str] = None,
    state: Optional[str] = None,
    enumerator_id: Optional[str] = None,
    status: Optional[str] = None,
    limit: int = 150,
    db: Session = Depends(get_db)
):
    query = db.query(AnomalyFlag)
    if severity and severity != "ALL":
        query = query.filter(AnomalyFlag.severity == severity)
    if state and state != "ALL":
        query = query.filter(AnomalyFlag.state == state)
    if enumerator_id and enumerator_id != "ALL":
        query = query.filter(AnomalyFlag.enumerator_id == enumerator_id)
    if status and status != "ALL":
        query = query.filter(AnomalyFlag.status == status)

    return query.order_by(desc(AnomalyFlag.risk_score)).limit(limit).all()

@router.get("/anomalies/{flag_id}", response_model=AnomalyFlagResponse)
def get_anomaly_by_id(flag_id: int, db: Session = Depends(get_db)):
    flag = db.query(AnomalyFlag).filter(AnomalyFlag.id == flag_id).first()
    if not flag:
        raise HTTPException(status_code=404, detail="Anomaly flag record not found")
    return flag

@router.post("/anomalies/{flag_id}/review")
def review_anomaly_flag(flag_id: int, review_req: ReviewActionRequest, db: Session = Depends(get_db)):
    flag = db.query(AnomalyFlag).filter(AnomalyFlag.id == flag_id).first()
    if not flag:
        raise HTTPException(status_code=404, detail="Anomaly flag not found")

    # Update anomaly status
    flag.status = review_req.decision

    # Store persistent audit review
    review = Review(
        record_id=flag.record_id,
        anomaly_flag_id=flag_id,
        reviewer_username="supervisor",
        reviewer_role="Data Supervisor",
        decision=review_req.decision,
        comments=review_req.comments
    )
    db.add(review)

    # Log action to immutable audit log
    audit = AuditLog(
        username="supervisor",
        action="SUPERVISOR_DECISION",
        dataset="PLFS_2026",
        details=f"Record {flag.record_id} updated to {review_req.decision}. Notes: {review_req.comments}"
    )
    db.add(audit)
    db.commit()

    return {"message": "Review recorded successfully", "decision": review_req.decision, "record_id": flag.record_id}

# ----------------- ENUMERATOR & CLUSTER ANALYSIS -----------------

@router.get("/enumerators", response_model=List[EnumeratorResponse])
def get_enumerators(db: Session = Depends(get_db)):
    enums = db.query(Enumerator).order_by(desc(func.abs(Enumerator.peer_deviation_score))).all()
    return enums

@router.get("/enumerators/{enum_id}")
def get_enumerator_detail(enum_id: str, db: Session = Depends(get_db)):
    enum = db.query(Enumerator).filter(Enumerator.enumerator_id == enum_id).first()
    if not enum:
        raise HTTPException(status_code=404, detail="Enumerator not found")
    
    anomalies = db.query(AnomalyFlag).filter(AnomalyFlag.enumerator_id == enum_id).all()
    return {
        "enumerator": enum,
        "flagged_records_count": len(anomalies),
        "recent_flags": anomalies[:10],
        "peer_comparison": {
            "enumerator_rate": enum.anomaly_rate,
            "peer_mean": 53.4,
            "z_score": enum.peer_deviation_score,
            "completion_velocity_mins": enum.avg_completion_time,
            "peer_velocity_mins": 25.0
        }
    }

@router.get("/clusters", response_model=List[ClusterResponse])
def get_clusters(db: Session = Depends(get_db)):
    clusters = db.query(Cluster).order_by(desc(Cluster.cluster_anomaly_score)).all()
    return clusters

@router.get("/clusters/{cluster_id}")
def get_cluster_detail(cluster_id: str, db: Session = Depends(get_db)):
    clu = db.query(Cluster).filter(Cluster.cluster_id == cluster_id).first()
    if not clu:
        raise HTTPException(status_code=404, detail="Cluster not found")
    anomalies = db.query(AnomalyFlag).filter(AnomalyFlag.cluster_id == cluster_id).all()
    return {
        "cluster": clu,
        "flagged_records_count": len(anomalies),
        "recent_flags": anomalies[:10]
    }

# ----------------- AGGREGATE & TEMPORAL -----------------

@router.get("/aggregates", response_model=List[AggregateMetricResponse])
def get_aggregates(db: Session = Depends(get_db)):
    aggs = db.query(AggregateMetric).all()
    return aggs

@router.get("/temporal")
def get_temporal_analysis():
    return {
        "indicator": "Worker Population Ratio (WPR)",
        "frequency": "Monthly",
        "survey_year": 2026,
        "historical_mean": 53.5,
        "upper_control_limit": 58.0,
        "lower_control_limit": 48.0,
        "data_points": [
            {"period": "2026-01", "observed": 52.4, "expected": 53.5, "ewma": 52.4, "is_anomaly": False},
            {"period": "2026-02", "observed": 53.1, "expected": 53.5, "ewma": 52.8, "is_anomaly": False},
            {"period": "2026-03", "observed": 52.8, "expected": 53.5, "ewma": 52.8, "is_anomaly": False},
            {"period": "2026-04", "observed": 53.9, "expected": 53.5, "ewma": 53.4, "is_anomaly": False},
            {"period": "2026-05", "observed": 53.2, "expected": 53.5, "ewma": 53.3, "is_anomaly": False},
            {"period": "2026-06", "observed": 76.2, "expected": 53.5, "ewma": 64.7, "is_anomaly": True, "note": "Temporal Spike detected in Uttar Pradesh Casual Labour"}
        ]
    }

# ----------------- INTEGRITY RULES ENGINE -----------------

@router.get("/rules", response_model=List[IntegrityRuleResponse])
def get_integrity_rules(db: Session = Depends(get_db)):
    rules = db.query(IntegrityRule).all()
    if not rules:
        # Populate default rules
        for r in DEFAULT_RULES:
            rule_obj = IntegrityRule(
                rule_code=r["rule_code"],
                rule_name=r["rule_name"],
                description=r["description"],
                rule_type=r["rule_type"],
                target_fields=r["target_fields"],
                condition_expression=r["condition_expression"],
                severity=r["severity"],
                is_active=True
            )
            db.add(rule_obj)
        db.commit()
        rules = db.query(IntegrityRule).all()
    return rules

@router.post("/rules", response_model=IntegrityRuleResponse)
def create_integrity_rule(rule_in: IntegrityRuleCreate, db: Session = Depends(get_db)):
    existing = db.query(IntegrityRule).filter(IntegrityRule.rule_code == rule_in.rule_code).first()
    if existing:
        raise HTTPException(status_code=400, detail="Rule code already exists")
    
    rule = IntegrityRule(**rule_in.dict())
    db.add(rule)
    
    audit = AuditLog(
        username="supervisor",
        action="CREATE_RULE",
        dataset="PLFS",
        details=f"Created rule {rule.rule_code}: {rule.rule_name}"
    )
    db.add(audit)
    db.commit()
    db.refresh(rule)
    return rule

@router.put("/rules/{rule_id}", response_model=IntegrityRuleResponse)
def update_integrity_rule(rule_id: int, rule_in: IntegrityRuleCreate, db: Session = Depends(get_db)):
    rule = db.query(IntegrityRule).filter(IntegrityRule.id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")
    
    for k, v in rule_in.dict().items():
        setattr(rule, k, v)
    
    db.commit()
    db.refresh(rule)
    return rule

@router.delete("/rules/{rule_id}")
def delete_integrity_rule(rule_id: int, db: Session = Depends(get_db)):
    rule = db.query(IntegrityRule).filter(IntegrityRule.id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")
    
    db.delete(rule)
    db.commit()
    return {"message": "Rule deleted"}

# ----------------- AI INSIGHTS -----------------

@router.get("/insights", response_model=AIInsightResponse)
def get_ai_insights(db: Session = Depends(get_db)):
    latest_run = db.query(ValidationRun).order_by(desc(ValidationRun.created_at)).first()
    tot = latest_run.total_records if latest_run else 4200
    flagged = latest_run.flagged_records if latest_run else 284
    high = latest_run.high_risk_records if latest_run else 92
    quality = latest_run.data_quality_score if latest_run else 94.8

    enums = db.query(Enumerator).order_by(desc(func.abs(Enumerator.peer_deviation_score))).limit(3).all()
    enum_dicts = [{"enumerator_id": e.enumerator_id, "district": e.district, "employment_rate": e.anomaly_rate, "peer_employment_rate": 53.4, "peer_deviation_score": e.peer_deviation_score} for e in enums]

    clusters = db.query(Cluster).order_by(desc(Cluster.cluster_anomaly_score)).limit(3).all()
    clu_dicts = [{"cluster_id": c.cluster_id, "state": c.state, "distribution_shift_score": c.distribution_shift_score} for c in clusters]

    temporal_data = [
        {"month_name": "2026-M06", "is_anomalous": True}
    ]

    return explainability_service.generate_executive_insights(
        total_records=tot,
        flagged_records=flagged,
        high_risk_records=high,
        quality_score=quality,
        top_enumerators=enum_dicts,
        top_clusters=clu_dicts,
        temporal_trends=temporal_data
    )

# ----------------- REPORTS & EXPORTS -----------------

@router.get("/reports")
def list_reports(db: Session = Depends(get_db)):
    return db.query(Report).order_by(desc(Report.created_at)).all()

@router.post("/reports")
def generate_report(req: ReportRequest, db: Session = Depends(get_db)):
    report_id = f"REP_{datetime.utcnow().strftime('%Y%m%d')}_{uuid.uuid4().hex[:6].upper()}"
    
    anomalies = db.query(AnomalyFlag).order_by(desc(AnomalyFlag.risk_score)).limit(50).all()
    anom_dicts = [{"record_id": a.record_id, "state": a.state, "enumerator_id": a.enumerator_id, "risk_score": a.risk_score, "severity": a.severity, "primary_reason": a.primary_reason} for a in anomalies]
    
    enums = db.query(Enumerator).order_by(desc(func.abs(Enumerator.peer_deviation_score))).limit(10).all()
    enum_dicts = [{"enumerator_id": e.enumerator_id, "state": e.state, "district": e.district, "total_records": e.total_records, "employment_rate": e.anomaly_rate, "peer_employment_rate": 53.4, "peer_deviation_score": e.peer_deviation_score, "risk_level": e.risk_level} for e in enums]

    summary = {
        "total_records": 4200,
        "flagged_records": len(anomalies),
        "high_risk_records": sum(1 for a in anomalies if a.severity in ["CRITICAL", "HIGH"]),
        "data_quality_score": 94.8
    }

    if req.file_format.upper() == "CSV":
        file_path = report_service.export_csv_anomalies(report_id, anom_dicts)
    elif req.file_format.upper() == "JSON":
        file_path = report_service.export_json_anomalies(report_id, {"summary": summary, "anomalies": anom_dicts})
    else:
        file_path = report_service.generate_html_report(report_id, req.title, req.report_type, summary, anom_dicts, enum_dicts)

    rep_obj = Report(
        report_id=report_id,
        title=req.title,
        report_type=req.report_type,
        file_format=req.file_format.upper(),
        file_path=file_path,
        metrics_summary=summary
    )
    db.add(rep_obj)

    audit = AuditLog(
        username="supervisor",
        action="REPORT_EXPORT",
        dataset="PLFS_2026",
        details=f"Exported {req.report_type} in {req.file_format} format (ID: {report_id})"
    )
    db.add(audit)
    db.commit()

    return {"report_id": report_id, "file_path": file_path, "file_format": req.file_format}

# ----------------- AUDIT LOGS -----------------

@router.get("/audit-logs")
def get_audit_logs(limit: int = 100, db: Session = Depends(get_db)):
    return db.query(AuditLog).order_by(desc(AuditLog.timestamp)).limit(limit).all()

# ----------------- SETTINGS & MODEL MANAGEMENT -----------------

@router.get("/settings")
def get_system_settings():
    return {
        "risk_weights": {
            "integrity_rules": 0.30,
            "historical_baseline": 0.20,
            "isolation_forest_ml": 0.25,
            "enumerator_peer_dev": 0.15,
            "cluster_temporal": 0.10
        },
        "ml_hyperparameters": {
            "isolation_forest_estimators": 120,
            "isolation_forest_contamination": 0.04,
            "lof_neighbors": 25,
            "dbscan_eps": 1.8,
            "dbscan_min_samples": 8
        },
        "local_llm": {
            "enabled": True,
            "provider": "Ollama Local Instance",
            "model": "llama3.1:latest",
            "fallback": "Deterministic Template Engine (Active)"
        },
        "esigma_gateway": {
            "api_version": "v1-preview",
            "integration_mode": "Phase 1 - Standalone Intelligent Layer",
            "future_sync": "Enabled"
        }
    }
