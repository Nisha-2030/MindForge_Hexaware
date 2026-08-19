"""
Probabilistic Risk Scoring Engine
Synthesizes multi-source evidence into a single 0-100 Risk Score:
- Integrity Rule Violations (Weight: 30%)
- Historical Baseline Deviations (Weight: 20%)
- Unsupervised ML Scores (Isolation Forest + LOF) (Weight: 25%)
- Enumerator Peer Deviation (Weight: 15%)
- Cluster & Temporal Deviations (Weight: 10%)

Severity Scale:
- 0 to 30: LOW (Trust Score: 70-100) -> Status: NORMAL
- 31 to 60: MEDIUM (Trust Score: 40-69) -> Status: REVIEW
- 61 to 80: HIGH (Trust Score: 20-39) -> Status: REVIEW / ANOMALOUS
- 81 to 100: CRITICAL (Trust Score: 0-19) -> Status: ANOMALOUS
"""

from typing import Dict, Any, List

class RiskScoringEngine:
    def __init__(
        self,
        rule_weight: float = 0.30,
        historical_weight: float = 0.20,
        ml_weight: float = 0.25,
        enumerator_weight: float = 0.15,
        cluster_temporal_weight: float = 0.10
    ):
        self.w_rule = rule_weight
        self.w_hist = historical_weight
        self.w_ml = ml_weight
        self.w_enum = enumerator_weight
        self.w_clu_temp = cluster_temporal_weight

    def calculate_risk(
        self,
        rule_violations: List[Dict[str, Any]],
        historical_metrics: Dict[str, Any],
        ml_anomaly_score: float,
        lof_score: float,
        enumerator_peer_dev: float,
        cluster_anomaly_score: float,
        is_temporal_spike: bool
    ) -> Dict[str, Any]:
        # 1. Rule Risk (0 - 100)
        rule_score = 0.0
        for v in rule_violations:
            sev = v.get("severity", "LOW")
            if sev == "CRITICAL":
                rule_score = max(rule_score, 95.0)
            elif sev == "HIGH":
                rule_score = max(rule_score, 75.0)
            elif sev == "MEDIUM":
                rule_score = max(rule_score, 45.0)
            else:
                rule_score = max(rule_score, 20.0)

        # 2. Historical Risk (0 - 100)
        comp_z = historical_metrics.get("completion_time_z", 0.0)
        earn_z = historical_metrics.get("earnings_z", 0.0)
        hist_score = min(max(comp_z, earn_z) * 25.0, 100.0)

        # 3. ML Risk (0 - 100)
        ml_score = max(ml_anomaly_score, lof_score) * 100.0

        # 4. Enumerator Risk (0 - 100)
        enum_score = min(abs(enumerator_peer_dev) * 20.0, 100.0)

        # 5. Cluster & Temporal Risk (0 - 100)
        temp_score = 75.0 if is_temporal_spike else 0.0
        clu_temp_score = max(cluster_anomaly_score, temp_score)

        # Weighted aggregate
        composite_risk = (
            (self.w_rule * rule_score) +
            (self.w_hist * hist_score) +
            (self.w_ml * ml_score) +
            (self.w_enum * enum_score) +
            (self.w_clu_temp * clu_temp_score)
        )

        final_risk = round(min(max(composite_risk, 0.0), 100.0), 1)
        trust_score = round(100.0 - final_risk, 1)

        if final_risk >= 81.0:
            severity = "CRITICAL"
            status = "ANOMALOUS"
        elif final_risk >= 61.0:
            severity = "HIGH"
            status = "REVIEW"
        elif final_risk >= 31.0:
            severity = "MEDIUM"
            status = "REVIEW"
        else:
            severity = "LOW"
            status = "NORMAL"

        return {
            "risk_score": final_risk,
            "trust_score": trust_score,
            "severity": severity,
            "status": status,
            "breakdown": {
                "rule_risk": round(rule_score, 1),
                "historical_risk": round(hist_score, 1),
                "ml_risk": round(ml_score, 1),
                "enumerator_risk": round(enum_score, 1),
                "cluster_temporal_risk": round(clu_temp_score, 1)
            }
        }

risk_scoring_engine = RiskScoringEngine()
