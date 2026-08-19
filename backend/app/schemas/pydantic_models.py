from typing import List, Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    username: str
    role: str
    full_name: str

class LoginRequest(BaseModel):
    username: str
    password: str

class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    full_name: str
    role: str
    is_active: bool

class ValidationRequest(BaseModel):
    survey_id: str = "PLFS"
    round_name: Optional[str] = "Round-82"
    year: Optional[int] = 2026
    month: Optional[int] = None
    state: Optional[str] = None
    district: Optional[str] = None
    enumerator_id: Optional[str] = None
    cluster_id: Optional[str] = None
    validation_type: str = "Full Validation" # Quick, Full, Historical, ML, Aggregate
    use_ml_models: bool = True
    use_rules: bool = True
    use_baselines: bool = True

class AnomalyFlagResponse(BaseModel):
    id: int
    record_id: str
    state: Optional[str]
    district: Optional[str]
    cluster_id: Optional[str]
    enumerator_id: Optional[str]
    risk_score: float
    trust_score: float
    severity: str
    anomaly_category: str
    primary_reason: str
    ai_explanation: Optional[str]
    evidence_json: Optional[Dict[str, Any]]
    status: str
    created_at: datetime

class ReviewActionRequest(BaseModel):
    record_id: str
    anomaly_flag_id: Optional[int] = None
    decision: str # MARK NORMAL, CONFIRM ANOMALY, NEEDS INVESTIGATION
    comments: str

class IntegrityRuleCreate(BaseModel):
    rule_code: str
    rule_name: str
    description: Optional[str] = None
    rule_type: str
    target_fields: str
    condition_expression: str
    severity: str = "HIGH"
    is_active: bool = True

class IntegrityRuleResponse(IntegrityRuleCreate):
    id: int
    total_triggers: int
    last_executed: Optional[datetime]
    created_at: datetime

class EnumeratorResponse(BaseModel):
    id: int
    enumerator_id: str
    supervisor_id: Optional[str]
    state: Optional[str]
    district: Optional[str]
    total_records: int
    anomaly_count: int
    anomaly_rate: float
    missing_rate: float
    duplicate_rate: float
    avg_completion_time: float
    peer_deviation_score: float
    risk_level: str
    status: str

class ClusterResponse(BaseModel):
    id: int
    cluster_id: str
    state: Optional[str]
    district: Optional[str]
    stratum: Optional[str]
    total_households: int
    total_records: int
    anomaly_rate: float
    distribution_shift_score: float
    cluster_anomaly_score: float
    risk_level: str
    latitude: Optional[float]
    longitude: Optional[float]

class AggregateMetricResponse(BaseModel):
    id: int
    level: str
    entity_name: str
    indicator: str
    period: str
    observed_value: float
    expected_value: float
    deviation: float
    z_score: float
    risk_level: str

class DashboardOverview(BaseModel):
    total_records: int
    validated_records: int
    flagged_records: int
    high_risk_records: int
    normal_records: int
    data_quality_score: float
    severity_distribution: Dict[str, int]
    level_distribution: Dict[str, int]
    state_anomalies: List[Dict[str, Any]]
    monthly_trend: List[Dict[str, Any]]
    top_risky_enumerators: List[Dict[str, Any]]
    top_risky_clusters: List[Dict[str, Any]]

class AIInsightResponse(BaseModel):
    generated_at: str
    executive_summary: str
    key_findings: List[str]
    enumerator_insights: List[str]
    cluster_insights: List[str]
    temporal_insights: List[str]
    recommendations: List[str]

class ReportRequest(BaseModel):
    title: str
    report_type: str # Validation, Record Anomaly, Enumerator, Cluster, Aggregate, Monthly Quality, Executive Summary
    file_format: str = "PDF" # PDF, CSV, JSON
