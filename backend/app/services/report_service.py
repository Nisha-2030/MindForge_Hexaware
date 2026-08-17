from typing import Dict, List, Any
from app.models.schemas import SurveySummary

class ReportService:
    @staticmethod
    def generate_full_export_payload(
        survey: Dict[str, Any],
        summary: Dict[str, Any],
        responses: List[Dict[str, Any]],
        rules: List[Dict[str, Any]],
        ai_report: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Creates a comprehensive exportable JSON object."""
        return {
            "platform": "SurveyTrust AI",
            "version": "1.0.0",
            "survey_info": {
                "survey_id": survey.get("survey_id"),
                "name": survey.get("name"),
                "filename": survey.get("filename"),
                "uploaded_at": survey.get("uploaded_at"),
                "total_rows": survey.get("total_responses")
            },
            "validation_summary": summary,
            "executive_ai_report": ai_report,
            "rules_applied": rules,
            "flagged_responses_sample": [
                {
                    "response_id": r.get("response_id"),
                    "trust_score": r.get("trust_score"),
                    "risk_score": r.get("risk_score"),
                    "status": r.get("status"),
                    "main_issue": r.get("main_issue"),
                    "evidence": r.get("evidence"),
                    "explanation": r.get("explanation")
                }
                for r in responses if r.get("status") in ["NEEDS REVIEW", "SUSPICIOUS", "INVALID"]
            ][:50]
        }

report_service = ReportService()
