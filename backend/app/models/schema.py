from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Text, ForeignKey, JSON
from sqlalchemy.orm import relationship
from backend.app.core.database import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(100), nullable=False)
    role = Column(String(50), default="Data Supervisor") # Administrator, HSD Official, Data Supervisor, Field Supervisor, Analyst
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class Survey(Base):
    __tablename__ = "surveys"
    id = Column(Integer, primary_key=True, index=True)
    survey_code = Column(String(20), unique=True, index=True, nullable=False) # e.g. PLFS, ASI, HCES
    survey_name = Column(String(150), nullable=False)
    description = Column(Text)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class SurveyRound(Base):
    __tablename__ = "survey_rounds"
    id = Column(Integer, primary_key=True, index=True)
    survey_code = Column(String(20), index=True, nullable=False)
    round_name = Column(String(50), nullable=False)
    year = Column(Integer, nullable=False)
    start_month = Column(Integer, default=1)
    end_month = Column(Integer, default=12)
    is_baseline = Column(Boolean, default=False)

class SurveyRecord(Base):
    __tablename__ = "records"
    id = Column(Integer, primary_key=True, index=True)
    record_id = Column(String(50), unique=True, index=True, nullable=False)
    survey_id = Column(String(20), default="PLFS", index=True)
    round = Column(String(50), index=True)
    year = Column(Integer, index=True)
    month = Column(Integer, index=True)
    state = Column(String(50), index=True)
    district = Column(String(50), index=True)
    region = Column(String(50))
    stratum = Column(String(50))
    cluster_id = Column(String(50), index=True)
    household_id = Column(String(50), index=True)
    person_id = Column(String(50), index=True)
    enumerator_id = Column(String(50), index=True)
    supervisor_id = Column(String(50), index=True)
    age = Column(Integer)
    gender = Column(String(20))
    education = Column(String(100))
    social_group = Column(String(50))
    marital_status = Column(String(50))
    household_size = Column(Integer)
    employment_status = Column(String(100))
    labour_force_status = Column(String(100))
    employment_type = Column(String(100))
    industry_nic = Column(String(100))
    occupation_nco = Column(String(100))
    hours_worked_week = Column(Float)
    monthly_earnings = Column(Float)
    survey_date = Column(String(20))
    completion_time_minutes = Column(Float)
    remarks = Column(Text)
    injected_anomaly_type = Column(String(100), default="Normal") # For synthetic evaluation only
    created_at = Column(DateTime, default=datetime.utcnow)

class HistoricalBaseline(Base):
    __tablename__ = "historical_baselines"
    id = Column(Integer, primary_key=True, index=True)
    survey_code = Column(String(20), default="PLFS")
    level = Column(String(50), index=True) # National, State, District, Cluster, Enumerator
    entity_key = Column(String(100), index=True) # e.g., "National", "Maharashtra", "Mumbai"
    metric_name = Column(String(100), index=True) # e.g. "employment_rate", "avg_wage", "completion_time"
    mean = Column(Float)
    median = Column(Float)
    std = Column(Float)
    min_val = Column(Float)
    max_val = Column(Float)
    p25 = Column(Float)
    p75 = Column(Float)
    sample_size = Column(Integer)
    updated_at = Column(DateTime, default=datetime.utcnow)

class ValidationRun(Base):
    __tablename__ = "validation_runs"
    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(String(64), unique=True, index=True, nullable=False)
    survey_id = Column(String(20), default="PLFS")
    round_name = Column(String(50))
    validation_type = Column(String(50)) # Quick, Full, Historical, ML, Aggregate
    total_records = Column(Integer, default=0)
    flagged_records = Column(Integer, default=0)
    high_risk_records = Column(Integer, default=0)
    normal_records = Column(Integer, default=0)
    data_quality_score = Column(Float, default=100.0) # 0 to 100
    status = Column(String(30), default="PENDING") # PENDING, PROCESSING, COMPLETED, FAILED
    progress_percentage = Column(Float, default=0.0)
    execution_time_seconds = Column(Float, default=0.0)
    run_by = Column(String(100), default="System")
    created_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)

class AnomalyFlag(Base):
    __tablename__ = "anomaly_flags"
    id = Column(Integer, primary_key=True, index=True)
    validation_job_id = Column(String(64), index=True)
    record_id = Column(String(50), index=True, nullable=False)
    state = Column(String(50), index=True)
    district = Column(String(50), index=True)
    cluster_id = Column(String(50), index=True)
    enumerator_id = Column(String(50), index=True)
    risk_score = Column(Float, index=True) # 0 to 100
    trust_score = Column(Float) # 100 - risk_score
    severity = Column(String(20), index=True) # LOW, MEDIUM, HIGH, CRITICAL
    anomaly_category = Column(String(100), index=True) # Rule, Historical, ML, Enumerator, Cluster, Temporal, Duplicate
    primary_reason = Column(Text)
    ai_explanation = Column(Text)
    evidence_json = Column(JSON) # Detailed decomposition of all signals
    status = Column(String(30), default="REVIEW") # REVIEW, CONFIRMED, REJECTED (NORMAL), INVESTIGATING
    created_at = Column(DateTime, default=datetime.utcnow)

class Enumerator(Base):
    __tablename__ = "enumerators"
    id = Column(Integer, primary_key=True, index=True)
    enumerator_id = Column(String(50), unique=True, index=True, nullable=False)
    supervisor_id = Column(String(50))
    state = Column(String(50))
    district = Column(String(50))
    total_records = Column(Integer, default=0)
    anomaly_count = Column(Integer, default=0)
    anomaly_rate = Column(Float, default=0.0) # Percentage
    missing_rate = Column(Float, default=0.0)
    duplicate_rate = Column(Float, default=0.0)
    avg_completion_time = Column(Float, default=0.0)
    peer_deviation_score = Column(Float, default=0.0) # Z-score vs peers
    risk_level = Column(String(20), default="LOW")
    status = Column(String(50), default="Active")
    updated_at = Column(DateTime, default=datetime.utcnow)

class Cluster(Base):
    __tablename__ = "clusters"
    id = Column(Integer, primary_key=True, index=True)
    cluster_id = Column(String(50), unique=True, index=True, nullable=False)
    state = Column(String(50), index=True)
    district = Column(String(50), index=True)
    stratum = Column(String(20))
    total_households = Column(Integer, default=0)
    total_records = Column(Integer, default=0)
    anomaly_rate = Column(Float, default=0.0)
    distribution_shift_score = Column(Float, default=0.0)
    cluster_anomaly_score = Column(Float, default=0.0)
    risk_level = Column(String(20), default="LOW")
    latitude = Column(Float, nullable=True) # Approximate district level coords for map privacy
    longitude = Column(Float, nullable=True)
    updated_at = Column(DateTime, default=datetime.utcnow)

class AggregateMetric(Base):
    __tablename__ = "aggregate_metrics"
    id = Column(Integer, primary_key=True, index=True)
    level = Column(String(50), index=True) # National, State, District
    entity_name = Column(String(100), index=True)
    indicator = Column(String(100), index=True) # LFPR, WPR, Unemployment Rate, Avg Wage
    period = Column(String(50), index=True) # e.g. "2026-06", "Q1-2026"
    observed_value = Column(Float)
    expected_value = Column(Float)
    deviation = Column(Float) # Difference or percentage deviation
    z_score = Column(Float)
    risk_level = Column(String(20), default="NORMAL") # NORMAL, ELEVATED, CRITICAL
    updated_at = Column(DateTime, default=datetime.utcnow)

class IntegrityRule(Base):
    __tablename__ = "integrity_rules"
    id = Column(Integer, primary_key=True, index=True)
    rule_code = Column(String(50), unique=True, index=True, nullable=False)
    rule_name = Column(String(150), nullable=False)
    description = Column(Text)
    rule_type = Column(String(50)) # Referential, Existential, Domain, Range, Cross-Field, Conditional
    target_fields = Column(String(200))
    condition_expression = Column(Text, nullable=False) # e.g. "age < 0 or age > 120"
    severity = Column(String(20), default="HIGH") # LOW, MEDIUM, HIGH, CRITICAL
    is_active = Column(Boolean, default=True)
    total_triggers = Column(Integer, default=0)
    last_executed = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class Review(Base):
    __tablename__ = "reviews"
    id = Column(Integer, primary_key=True, index=True)
    record_id = Column(String(50), index=True, nullable=False)
    anomaly_flag_id = Column(Integer, nullable=True)
    reviewer_username = Column(String(50), nullable=False)
    reviewer_role = Column(String(50), nullable=False)
    decision = Column(String(50), nullable=False) # MARK NORMAL, CONFIRM ANOMALY, NEEDS INVESTIGATION
    comments = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class Report(Base):
    __tablename__ = "reports"
    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(String(64), unique=True, index=True, nullable=False)
    title = Column(String(200), nullable=False)
    report_type = Column(String(50), nullable=False) # Validation, Record Anomaly, Enumerator, Cluster, Aggregate, Monthly Quality, Executive Summary
    generated_by = Column(String(50), default="System")
    file_format = Column(String(20), default="PDF")
    file_path = Column(String(255))
    metrics_summary = Column(JSON)
    created_at = Column(DateTime, default=datetime.utcnow)

class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), index=True, nullable=False)
    action = Column(String(100), index=True, nullable=False) # LOGIN, UPLOAD, VALIDATE, REVIEW, RULE_CHANGE, REPORT_EXPORT
    dataset = Column(String(100), default="PLFS_2026")
    details = Column(Text)
    ip_address = Column(String(50), default="127.0.0.1")
    timestamp = Column(DateTime, default=datetime.utcnow)

class ModelVersion(Base):
    __tablename__ = "model_versions"
    id = Column(Integer, primary_key=True, index=True)
    model_name = Column(String(100), nullable=False) # Isolation Forest, LOF, DBSCAN, PCA
    version = Column(String(20), nullable=False) # e.g. "1.0"
    training_period = Column(String(100)) # "2024-2025"
    features_used = Column(Text)
    hyperparameters = Column(JSON)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class SystemSetting(Base):
    __tablename__ = "system_settings"
    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(50), unique=True, index=True, nullable=False)
    value = Column(String(255), nullable=False)
    description = Column(Text)
    updated_at = Column(DateTime, default=datetime.utcnow)
