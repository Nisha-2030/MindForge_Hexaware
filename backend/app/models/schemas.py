from pydantic import BaseModel, Field
from typing import Dict, List, Any, Optional
from enum import Enum
from datetime import datetime

class ResponseStatus(str, Enum):
    TRUSTED = "TRUSTED"
    NEEDS_REVIEW = "NEEDS REVIEW"
    SUSPICIOUS = "SUSPICIOUS"
    INVALID = "INVALID"

class SeverityLevel(str, Enum):
    ERROR = "Error"
    WARNING = "Warning"
    INFO = "Info"

class RuleType(str, Enum):
    RANGE = "Range"
    REQUIRED = "Required"
    DATA_TYPE = "Data Type"
    ALLOWED_SET = "Allowed Set"
    FORMAT = "Format"
    DUPLICATE = "Duplicate"
    PATTERN = "Pattern"
    COMPLETION_TIME = "Completion Time"
    CUSTOM = "Custom"

class ColumnMapping(BaseModel):
    response_id_col: Optional[str] = "response_id"
    age_col: Optional[str] = "respondent_age"
    completion_time_col: Optional[str] = "completion_time_seconds"
    text_cols: List[str] = Field(default_factory=list)
    rating_cols: List[str] = Field(default_factory=list)
    categorical_cols: List[str] = Field(default_factory=list)
    numerical_cols: List[str] = Field(default_factory=list)

class ValidationRangeConfig(BaseModel):
    min_age: Optional[float] = 1.0
    max_age: Optional[float] = 120.0
    min_rating: Optional[float] = 1.0
    max_rating: Optional[float] = 5.0
    min_completion_time_sec: Optional[float] = 30.0

class SurveyUploadResponse(BaseModel):
    survey_id: str
    filename: str
    file_size_bytes: int
    row_count: int
    column_count: int
    columns: List[str]
    detected_types: Dict[str, str]
    missing_counts: Dict[str, int]
    preview_rows: List[Dict[str, Any]]
    suggested_mappings: ColumnMapping

class SurveyAnalyzeRequest(BaseModel):
    column_mapping: Optional[ColumnMapping] = None
    validation_config: Optional[ValidationRangeConfig] = None
    custom_weights: Optional[Dict[str, float]] = None

class RuleSchema(BaseModel):
    rule_id: str
    name: str
    column: str
    rule_type: RuleType
    condition: str
    severity: SeverityLevel
    status: bool = True
    params: Optional[Dict[str, Any]] = None

class RuleCreate(BaseModel):
    name: str
    column: str
    rule_type: RuleType
    condition: str
    severity: SeverityLevel
    status: bool = True
    params: Optional[Dict[str, Any]] = None

class RuleUpdate(BaseModel):
    name: Optional[str] = None
    column: Optional[str] = None
    rule_type: Optional[RuleType] = None
    condition: Optional[str] = None
    severity: Optional[SeverityLevel] = None
    status: Optional[bool] = None
    params: Optional[Dict[str, Any]] = None

class ReviewCreate(BaseModel):
    decision: ResponseStatus
    reviewer: str = "Survey Admin"
    notes: Optional[str] = ""

class ReviewSchema(BaseModel):
    review_id: str
    survey_id: str
    response_id: str
    decision: ResponseStatus
    reviewer: str
    notes: Optional[str] = ""
    timestamp: str

class EvidenceDetail(BaseModel):
    rule_violations: List[str] = Field(default_factory=list)
    rule_score: float = 0.0
    anomaly_score: float = 0.0
    anomaly_reason: Optional[str] = None
    duplicate_similarity_score: float = 0.0
    matched_response_id: Optional[str] = None
    straight_line_ratio: float = 0.0
    pattern_score: float = 0.0
    completion_time_score: float = 0.0
    completion_time_seconds: Optional[float] = None
    statistical_outlier_fields: List[str] = Field(default_factory=list)
    detected_issues: List[str] = Field(default_factory=list)

class ValidationResultSchema(BaseModel):
    response_id: str
    survey_id: str
    trust_score: float
    risk_score: float
    status: ResponseStatus
    main_issue: str
    evidence: EvidenceDetail
    original_data: Dict[str, Any]
    explanation: Optional[str] = None
    recommendation: Optional[str] = None
    review: Optional[ReviewSchema] = None

class SurveySummary(BaseModel):
    survey_id: str
    name: str
    filename: str
    uploaded_at: str
    total_responses: int
    trusted_count: int
    needs_review_count: int
    suspicious_count: int
    invalid_count: int
    overall_trust_score: float
    data_quality_score: float
    issue_counts: Dict[str, int]
    avg_completion_time: Optional[float] = None
    median_completion_time: Optional[float] = None
    is_analyzed: bool = False

class SettingsSchema(BaseModel):
    duplicate_similarity_threshold: float = 0.85
    anomaly_threshold: float = 70.0
    fast_completion_threshold_seconds: float = 60.0
    straight_line_threshold: float = 0.80
    contamination_rate: float = 0.05
    weight_rule_violation: float = 0.20
    weight_ml_anomaly: float = 0.25
    weight_duplicate: float = 0.20
    weight_pattern: float = 0.15
    weight_completion_time: float = 0.20
    trusted_max_risk: float = 30.0
    review_max_risk: float = 70.0
    enable_gemini_explanations: bool = True
    gemini_api_key_configured: bool = False

class AIInsightResponse(BaseModel):
    survey_id: str
    survey_health: str
    health_score: float
    key_findings: List[str]
    major_data_quality_issues: List[str]
    suspicious_response_patterns: List[str]
    recommendations: List[str]
    generated_at: str
    model_used: str

class AIReportResponse(BaseModel):
    survey_id: str
    survey_name: str
    executive_summary: str
    methodology_overview: str
    data_quality_breakdown: Dict[str, Any]
    critical_findings: List[str]
    actionable_recommendations: List[str]
    generated_at: str
