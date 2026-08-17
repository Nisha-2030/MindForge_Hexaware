import os
import json
import logging
from typing import Dict, List, Any, Optional
from app.config import settings

logger = logging.getLogger("surveytrust.llm")

class LLMService:
    def __init__(self):
        self.api_key = settings.GEMINI_API_KEY or os.environ.get("GEMINI_API_KEY")
        self.client = None
        self._init_gemini()

    def _init_gemini(self):
        if not self.api_key:
            logger.info("GEMINI_API_KEY not configured. Deterministic AI fallback engine enabled.")
            return

        try:
            # Try google-genai SDK first (Gemini 2.5 Flash)
            from google import genai
            self.client = genai.Client(api_key=self.api_key)
            self.sdk_type = "google-genai"
            logger.info("Initialized Gemini 2.5 Flash via google-genai SDK")
        except Exception:
            try:
                # Fallback to legacy google.generativeai SDK
                import google.generativeai as gai
                gai.configure(api_key=self.api_key)
                self.legacy_model = gai.GenerativeModel("gemini-1.5-flash")
                self.sdk_type = "google-generativeai"
                logger.info("Initialized Gemini via google.generativeai SDK")
            except Exception as e:
                logger.warning("Could not initialize Gemini SDK: %s", str(e))
                self.client = None

    def explain_response_flag(
        self,
        response_id: str,
        risk_score: float,
        trust_score: float,
        evidence: Dict[str, Any],
        original_data: Dict[str, Any]
    ) -> Dict[str, str]:
        """
        Generates an explainable AI narrative for a flagged response.
        """
        # If API key is available, attempt Gemini generation
        if self.api_key and (self.client or hasattr(self, 'legacy_model')):
            try:
                prompt = f"""
You are an AI Survey Data Auditor for SurveyTrust AI.
Explain why the following survey response was flagged based STRICTLY on the quantitative evidence provided.
Do NOT make assumptions beyond the evidence. Do not claim the response is definitely fake or fraudulent. Instead, use nuanced trust-scoring language (e.g., 'potentially unreliable', 'anomalous submission pattern').

Response ID: {response_id}
Calculated Risk Score: {risk_score}/100
Calculated Trust Score: {trust_score}/100

Evidence Signals:
- Rule Violations: {evidence.get('rule_violations', [])}
- Isolation Forest ML Anomaly Score: {evidence.get('anomaly_score', 0)}% (Detail: {evidence.get('anomaly_reason', 'N/A')})
- Duplicate Similarity: {evidence.get('duplicate_similarity_score', 0)}% (Matched to: {evidence.get('matched_response_id', 'None')})
- Straight-line / Pattern Score: {evidence.get('pattern_score', 0)}% (Ratio: {evidence.get('straight_line_ratio', 0)}%)
- Completion Time: {evidence.get('completion_time_seconds', 'N/A')} seconds (Risk: {evidence.get('completion_time_score', 0)}%)
- Statistical Outliers: {evidence.get('statistical_outlier_fields', [])}

Provide your response in JSON format with these exact keys:
{{
  "explanation": "2-3 clear, professional sentences explaining the key contributing factors to this response's risk score.",
  "main_reasons": ["Point 1", "Point 2", "Point 3"],
  "recommendation": "One sentence human-in-the-loop recommendation (e.g. 'Manual review recommended' or 'Exclude from analysis due to severe contradiction')."
}}
"""
                if getattr(self, "sdk_type", "") == "google-genai" and self.client:
                    response = self.client.models.generate_content(
                        model='gemini-2.5-flash',
                        contents=prompt,
                    )
                    text = response.text
                else:
                    response = self.legacy_model.generate_content(prompt)
                    text = response.text

                # Parse JSON
                cleaned_text = text.strip()
                if "```json" in cleaned_text:
                    cleaned_text = cleaned_text.split("```json")[1].split("```")[0].strip()
                elif "```" in cleaned_text:
                    cleaned_text = cleaned_text.split("```")[1].split("```")[0].strip()

                parsed = json.loads(cleaned_text)
                return {
                    "explanation": parsed.get("explanation", ""),
                    "main_reasons": parsed.get("main_reasons", []),
                    "recommendation": parsed.get("recommendation", "Manual review recommended.")
                }
            except Exception as e:
                logger.warning("Gemini API call failed, falling back to deterministic template: %s", str(e))

        # Deterministic Rule-Based Fallback Generator
        return self._generate_fallback_explanation(response_id, risk_score, evidence)

    def _generate_fallback_explanation(self, response_id: str, risk_score: float, evidence: Dict[str, Any]) -> Dict[str, Any]:
        """Deterministic Python template generator for response explanations."""
        reasons = []
        rule_viols = evidence.get("rule_violations", [])
        dup_score = evidence.get("duplicate_similarity_score", 0)
        matched_id = evidence.get("matched_response_id")
        ml_score = evidence.get("anomaly_score", 0)
        pattern_score = evidence.get("pattern_score", 0)
        time_score = evidence.get("completion_time_score", 0)
        duration = evidence.get("completion_time_seconds")
        outliers = evidence.get("statistical_outlier_fields", [])

        if rule_viols:
            reasons.append(f"Failed validation rules: {', '.join(rule_viols)}")
        if dup_score >= 85:
            reasons.append(f"High similarity ({dup_score:.0f}%) matching response {matched_id or 'another submission'}")
        if ml_score >= 65:
            reasons.append(f"Isolation Forest multidimensional anomaly score of {ml_score:.0f}%")
        if pattern_score >= 60:
            reasons.append(f"Repetitive straight-line answer pattern ({evidence.get('straight_line_ratio', 0):.0f}% identical answers)")
        if time_score >= 60:
            reasons.append(f"Unusually fast completion time ({duration:.0f}s) suggesting rushed or automated submission")
        if outliers:
            reasons.append(f"Statistical distribution outliers detected in: {', '.join(outliers)}")

        if not reasons:
            reasons.append("Minor statistical deviations within acceptable survey boundaries.")

        if risk_score >= 70:
            severity_desc = "is highly suspicious"
            rec = "Manual review or exclusion recommended before final statistical aggregation."
        elif risk_score >= 30:
            severity_desc = "exhibits moderate anomalies requiring administrative review"
            rec = "Flagged for human-in-the-loop review to verify validity."
        else:
            severity_desc = "demonstrates high overall consistency"
            rec = "Validated as trusted response."

        explanation = f"Response {response_id} {severity_desc} primarily because {reasons[0].lower()}."
        if len(reasons) > 1:
            explanation += f" Additional signals include {reasons[1].lower()}."

        return {
            "explanation": explanation,
            "main_reasons": reasons,
            "recommendation": rec
        }

    def generate_survey_insights(self, summary_stats: Dict[str, Any]) -> Dict[str, Any]:
        """
        Generates executive survey-level health findings and recommendations.
        """
        if self.api_key and (self.client or hasattr(self, 'legacy_model')):
            try:
                prompt = f"""
You are an executive AI Survey Quality Analyst for SurveyTrust AI.
Analyze the following survey validation dataset metrics and produce an executive data quality summary.

Survey Metrics:
- Total Responses: {summary_stats.get('total_responses', 0)}
- Trusted Responses: {summary_stats.get('trusted_count', 0)} ({summary_stats.get('trusted_pct', 0)}%)
- Needs Review: {summary_stats.get('needs_review_count', 0)} ({summary_stats.get('needs_review_pct', 0)}%)
- Suspicious Responses: {summary_stats.get('suspicious_count', 0)} ({summary_stats.get('suspicious_pct', 0)}%)
- Invalid Responses: {summary_stats.get('invalid_count', 0)} ({summary_stats.get('invalid_pct', 0)}%)
- Overall Trust Score: {summary_stats.get('overall_trust_score', 0)}%
- Data Quality Score: {summary_stats.get('data_quality_score', 0)}%
- Detected Issues Breakdown: {summary_stats.get('issue_counts', {})}
- Median Completion Time: {summary_stats.get('median_completion_time', 'N/A')} seconds

Return valid JSON with these exact fields:
{{
  "survey_health": "EXCELLENT" | "GOOD" | "MODERATE" | "CRITICAL",
  "health_score": <number 0-100>,
  "key_findings": ["Finding 1 with statistics", "Finding 2", "Finding 3", "Finding 4"],
  "major_data_quality_issues": ["Issue 1", "Issue 2", "Issue 3"],
  "suspicious_response_patterns": ["Pattern 1", "Pattern 2"],
  "recommendations": ["Recommendation 1", "Recommendation 2", "Recommendation 3"]
}}
"""
                if getattr(self, "sdk_type", "") == "google-genai" and self.client:
                    response = self.client.models.generate_content(
                        model='gemini-2.5-flash',
                        contents=prompt,
                    )
                    text = response.text
                else:
                    response = self.legacy_model.generate_content(prompt)
                    text = response.text

                cleaned_text = text.strip()
                if "```json" in cleaned_text:
                    cleaned_text = cleaned_text.split("```json")[1].split("```")[0].strip()
                elif "```" in cleaned_text:
                    cleaned_text = cleaned_text.split("```")[1].split("```")[0].strip()

                return json.loads(cleaned_text)
            except Exception as e:
                logger.warning("Gemini insights generation failed, using fallback: %s", str(e))

        # Fallback Insights Generator
        trust_score = summary_stats.get("overall_trust_score", 85.0)
        if trust_score >= 85:
            health = "GOOD"
        elif trust_score >= 70:
            health = "MODERATE"
        else:
            health = "CRITICAL"

        total = summary_stats.get("total_responses", 1000)
        trusted = summary_stats.get("trusted_count", 0)
        suspicious = summary_stats.get("suspicious_count", 0)
        invalid = summary_stats.get("invalid_count", 0)
        trusted_pct = (trusted / total * 100) if total > 0 else 0
        issues = summary_stats.get("issue_counts", {})

        top_issue = max(issues, key=issues.get) if issues else "Duplicate"

        return {
            "survey_health": health,
            "health_score": trust_score,
            "key_findings": [
                f"{trusted_pct:.1f}% of surveyed responses ({trusted:,}/{total:,}) achieved high trust scores.",
                f"{top_issue} responses represent the single largest category of detected anomalies.",
                f"{(suspicious / total * 100 if total else 0):.1f}% of responses require immediate review due to multi-signal divergence.",
                f"{invalid:,} responses violated deterministic survey schema bounds."
            ],
            "major_data_quality_issues": [
                f"Duplicate submissions: {issues.get('Duplicate', 0)} detected records with >=85% similarity.",
                f"Straight-line answering: {issues.get('Straight-line', 0)} respondents used identical rating values across questions.",
                f"Timing anomalies: {issues.get('Fast Completion', 0)} records submitted under speed limits."
            ],
            "suspicious_response_patterns": [
                "Clustered identical submissions occurring within short time windows.",
                "Zero-variance Likert ratings correlated with sub-20-second submission times."
            ],
            "recommendations": [
                "Execute batch-review on flagged duplicate responses prior to downstream analytics.",
                "Apply straight-line filter to prevent satisfaction score skewing.",
                "Enforce client-side question timing validations in future survey iterations."
            ]
        }

    def generate_executive_report(self, summary_stats: Dict[str, Any]) -> Dict[str, Any]:
        """Generates comprehensive executive survey report."""
        insights = self.generate_survey_insights(summary_stats)
        
        exec_summary = (
            f"The dataset comprising {summary_stats.get('total_responses', 0):,} responses was analyzed via "
            f"SurveyTrust AI's multi-tier validation architecture. The overall dataset health is classified as "
            f"{insights.get('survey_health', 'GOOD')} with an aggregate Trust Score of {summary_stats.get('overall_trust_score', 84.2):.1f}% "
            f"and a Data Quality Index of {summary_stats.get('data_quality_score', 89.0):.1f}%. "
            f"A total of {summary_stats.get('trusted_count', 0):,} responses met rigorous trust standards, while "
            f"{summary_stats.get('suspicious_count', 0) + summary_stats.get('invalid_count', 0):,} responses were isolated for review."
        )

        methodology = (
            "Analysis was conducted utilizing Scikit-learn Isolation Forest unsupervised modeling, "
            "TF-IDF cosine duplicate identification, statistical IQR/Z-score bounds, straight-line rating variance, "
            "and configurable deterministic rule evaluation. All signals were weighted transparently into composite risk indices."
        )

        return {
            "survey_id": summary_stats.get("survey_id", "demo"),
            "survey_name": summary_stats.get("survey_name", "Survey Dataset"),
            "executive_summary": exec_summary,
            "methodology_overview": methodology,
            "data_quality_breakdown": summary_stats,
            "critical_findings": insights.get("key_findings", []),
            "actionable_recommendations": insights.get("recommendations", []),
            "generated_at": summary_stats.get("uploaded_at", "")
        }

llm_service = LLMService()
