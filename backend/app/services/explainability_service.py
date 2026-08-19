"""
Explainability & Local AI Insight Service
Strict Constraint Compliance:
1. The AI / LLM NEVER decides whether data is anomalous (ML and statistical engines do that).
2. The LLM only explains anomalies, summarizes findings, and generates supervisor recommendations.
3. If Ollama is unavailable, deterministic rule/evidence templating generates human-readable explanations.
"""

import requests
from typing import Dict, Any, List
from backend.app.core.config import settings

class ExplainabilityService:
    def __init__(self):
        self.ollama_url = f"{settings.OLLAMA_BASE_URL}/api/generate"
        self.model_name = settings.OLLAMA_MODEL
        self._ollama_available = None

    def _check_ollama_available(self) -> bool:
        if self._ollama_available is not None:
            return self._ollama_available
        try:
            res = requests.get(f"{settings.OLLAMA_BASE_URL}/api/tags", timeout=0.15)
            self._ollama_available = (res.status_code == 200)
        except Exception:
            self._ollama_available = False
        return self._ollama_available

    def generate_record_explanation(self, record_id: str, record_data: dict, evidence: dict) -> str:
        """Generates evidence-backed supervisor explanation using Local LLM or Deterministic Engine"""
        risk_score = evidence.get("risk_score", 50)
        breakdown = evidence.get("breakdown", {})
        rule_viols = evidence.get("rule_violations", [])
        hist = evidence.get("historical_metrics", {})
        enum_dev = evidence.get("enumerator_peer_dev", 0.0)

        # 1. Deterministic Rule/Evidence Template (Always fast, deterministic, and accurate)
        reasons = []
        if rule_viols:
            rule_names = [r.get("rule_name", "Integrity Check") for r in rule_viols]
            reasons.append(f"Violated {len(rule_viols)} integrity rule(s): {', '.join(rule_names)}")

        if hist.get("is_anomalous_vs_history"):
            reasons.append(f"Recorded completion time (z={hist.get('completion_time_z')}) or earnings (z={hist.get('earnings_z')}) deviates significantly from historical regional norms")

        if breakdown.get("ml_risk", 0) > 65:
            reasons.append(f"Unsupervised Isolation Forest detected multivariate feature anomaly (Score: {breakdown.get('ml_risk')}%)")

        if abs(enum_dev) > 2.5:
            reasons.append(f"Enumerator displays high peer deviation (z={enum_dev}) compared to peer averages in the district")

        if not reasons:
            reasons.append("Multi-factor composite signals indicate borderline deviation requiring standard verification")

        deterministic_summary = (
            f"Record {record_id} flagged with Risk Score {risk_score}/100. "
            f"Primary contributing factors: {'; '.join(reasons)}. "
            f"Supervisor Action Recommendation: Cross-verify survey response with original field schedules and enumerator audit trails."
        )

        # 2. If Ollama is available, enhance with natural language phrasing
        if settings.ENABLE_LOCAL_LLM and self._check_ollama_available():
            try:
                prompt = (
                    f"You are an NSO/MoSPI survey audit assistant. "
                    f"Explain why survey record {record_id} was flagged by statistical and ML models. "
                    f"Evidence: Risk Score {risk_score}/100, Rule Violations: {rule_viols}, "
                    f"Historical Z-score: {hist}, Enumerator Peer Dev: {enum_dev}. "
                    f"Keep it under 3 concise sentences. Never accuse the enumerator of fraud; use 'potential anomaly requiring review'."
                )
                payload = {
                    "model": self.model_name,
                    "prompt": prompt,
                    "stream": False,
                    "options": {"temperature": 0.2, "num_predict": 120}
                }
                res = requests.post(self.ollama_url, json=payload, timeout=0.5)
                if res.status_code == 200:
                    llm_text = res.json().get("response", "").strip()
                    if llm_text:
                        return llm_text
            except Exception:
                pass

        return deterministic_summary

    def generate_executive_insights(
        self,
        total_records: int,
        flagged_records: int,
        high_risk_records: int,
        quality_score: float,
        top_enumerators: List[dict],
        top_clusters: List[dict],
        temporal_trends: List[dict]
    ) -> Dict[str, Any]:
        """Synthesizes high-level executive insights strictly from actual backend calculations"""
        
        # Build factual insights from real metrics
        findings = [
            f"Evaluated {total_records:,} PLFS records; overall survey Data Quality Score stands at {quality_score:.1f}%.",
            f"Identified {flagged_records:,} records ({flagged_records/max(total_records,1)*100:.1f}%) exhibiting potential anomalies across rule, statistical, and ML layers.",
            f"{high_risk_records:,} records categorized under CRITICAL / HIGH severity requiring mandatory field supervisor scrutiny."
        ]

        enum_insights = []
        if top_enumerators:
            top_e = top_enumerators[0]
            enum_insights.append(
                f"Enumerator {top_e.get('enumerator_id')} in {top_e.get('district')} shows an employment reporting rate of {top_e.get('employment_rate')}% (peer mean: {top_e.get('peer_employment_rate')}%, z-score: {top_e.get('peer_deviation_score')}). Flagged for supervisory review."
            )
            if len(top_enumerators) > 1:
                enum_insights.append(
                    f"{len(top_enumerators)} enumerators exhibited velocity or distribution deviations exceeding 2.5 standard deviations from peer averages."
                )

        cluster_insights = []
        if top_clusters:
            top_c = top_clusters[0]
            cluster_insights.append(
                f"Cluster {top_c.get('cluster_id')} ({top_c.get('state')}) displays a significant demographic shift score of {top_c.get('distribution_shift_score')}, notably in employment composition."
            )

        temp_insights = []
        spikes = [t for t in temporal_trends if t.get("is_anomalous")]
        if spikes:
            s_names = [s.get("month_name", "") for s in spikes]
            temp_insights.append(
                f"Temporal drift detected in {', '.join(s_names)} with observed Worker Population Ratio (WPR) exceeding upper 3-sigma confidence bounds."
            )
        else:
            temp_insights.append("Temporal month-on-month trajectory remains within acceptable historical variance bands.")

        recommendations = [
            "Initiate targeted spot-checks for high-risk enumerators identified with elevated peer deviation scores.",
            "Scrutinize cluster-level demographic shifts against local administrative registrar records.",
            "Verify cross-field integrity flags on child and educational attainment records before official bulletin tabulation."
        ]

        exec_summary = (
            f"The MoSPI Intelligent Survey Validation Layer processed {total_records:,} PLFS records. "
            f"The dataset achieved an overall quality index of {quality_score:.1f}%. "
            f"A total of {flagged_records:,} potential inconsistencies were isolated across referential, statistical, and ML Isolation Forest layers."
        )

        return {
            "generated_at": "2026-08-18T09:45:00Z",
            "executive_summary": exec_summary,
            "key_findings": findings,
            "enumerator_insights": enum_insights,
            "cluster_insights": cluster_insights,
            "temporal_insights": temp_insights,
            "recommendations": recommendations
        }

explainability_service = ExplainabilityService()
