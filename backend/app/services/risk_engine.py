from typing import Dict, List, Any, Tuple, Optional
from app.models.schemas import ResponseStatus, EvidenceDetail, ValidationResultSchema
from app.config import settings

class RiskEngine:
    def __init__(self, custom_weights: Optional[Dict[str, float]] = None):
        self.weights = {
            "rule": settings.WEIGHT_RULE_VIOLATION,
            "anomaly": settings.WEIGHT_ML_ANOMALY,
            "duplicate": settings.WEIGHT_DUPLICATE,
            "pattern": settings.WEIGHT_PATTERN,
            "time": settings.WEIGHT_COMPLETION_TIME
        }
        if custom_weights:
            self.weights.update(custom_weights)
            
        # Normalize weights to sum to 1.0
        total_w = sum(self.weights.values())
        if total_w > 0:
            self.weights = {k: v / total_w for k, v in self.weights.items()}

    def calculate_risk_and_trust(
        self,
        evidence: EvidenceDetail,
        has_critical_error: bool
    ) -> Tuple[float, float, ResponseStatus, str]:
        """
        Calculates Risk Score (0-100), Trust Score (0-100), Status, and Main Issue summary.
        """
        # Multi-signal weighted formula
        raw_risk = (
            evidence.rule_score * self.weights["rule"] +
            evidence.anomaly_score * self.weights["anomaly"] +
            evidence.duplicate_similarity_score * self.weights["duplicate"] +
            evidence.pattern_score * self.weights["pattern"] +
            evidence.completion_time_score * self.weights["time"]
        )

        # Non-linear boost if multiple severe flags co-occur
        severe_flag_count = sum([
            1 for s in [
                evidence.rule_score > 70,
                evidence.anomaly_score > 75,
                evidence.duplicate_similarity_score > 85,
                evidence.pattern_score > 80,
                evidence.completion_time_score > 75
            ] if s
        ])

        if severe_flag_count >= 2:
            raw_risk = min(100.0, raw_risk * 1.15)
        elif severe_flag_count >= 3:
            raw_risk = min(100.0, raw_risk * 1.30)

        risk_score = round(float(min(100.0, max(0.0, raw_risk))), 1)
        trust_score = round(float(100.0 - risk_score), 1)

        # Status Classification
        if has_critical_error and evidence.rule_score >= 80.0:
            status = ResponseStatus.INVALID
        elif risk_score >= settings.REVIEW_MAX_RISK:
            status = ResponseStatus.SUSPICIOUS
        elif risk_score > settings.TRUSTED_MAX_RISK:
            status = ResponseStatus.NEEDS_REVIEW
        else:
            status = ResponseStatus.TRUSTED

        # Determine Primary Main Issue
        scores = {
            "Invalid Value / Rule": evidence.rule_score,
            "ML Anomaly": evidence.anomaly_score,
            "Duplicate": evidence.duplicate_similarity_score,
            "Straight-line": evidence.pattern_score,
            "Fast Completion": evidence.completion_time_score
        }

        # Filter to signals above threshold
        significant_issues = {k: v for k, v in scores.items() if v >= 40.0}
        if significant_issues:
            main_issue = max(significant_issues, key=significant_issues.get)
        elif evidence.detected_issues:
            main_issue = evidence.detected_issues[0]
        else:
            main_issue = "None"

        return risk_score, trust_score, status, main_issue
