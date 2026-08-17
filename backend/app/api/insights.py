from datetime import datetime
from fastapi import APIRouter, HTTPException, Query
from app.database import db_manager
from app.services.llm_service import llm_service
from app.services.report_service import report_service
from app.models.schemas import AIInsightResponse, AIReportResponse

router = APIRouter()

@router.get("/surveys/{survey_id}/insights", response_model=AIInsightResponse)
async def get_survey_insights(survey_id: str, refresh: bool = Query(False)):
    """Generates or retrieves executive AI insights for the survey."""
    survey = db_manager.surveys.find_one({"survey_id": survey_id})
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found")

    summary = survey.get("summary")
    if not summary:
        raise HTTPException(status_code=400, detail="Survey has not been analyzed yet. Please run analysis first.")

    # Check if insights already stored
    stored_insights = survey.get("ai_insights")
    if stored_insights and not refresh:
        return AIInsightResponse(**stored_insights)

    # Compute insight metrics
    total = summary.get("total_responses", 1)
    trusted = summary.get("trusted_count", 0)
    summary_stats = {
        **summary,
        "trusted_pct": round(trusted / total * 100, 1),
        "needs_review_pct": round(summary.get("needs_review_count", 0) / total * 100, 1),
        "suspicious_pct": round(summary.get("suspicious_count", 0) / total * 100, 1),
        "invalid_pct": round(summary.get("invalid_count", 0) / total * 100, 1),
    }

    insights_data = llm_service.generate_survey_insights(summary_stats)
    model_name = "Gemini 2.5 Flash" if llm_service.api_key else "Deterministic Rule Engine (Fallback)"

    response_payload = AIInsightResponse(
        survey_id=survey_id,
        survey_health=insights_data.get("survey_health", "GOOD"),
        health_score=float(insights_data.get("health_score", summary.get("overall_trust_score", 84.0))),
        key_findings=insights_data.get("key_findings", []),
        major_data_quality_issues=insights_data.get("major_data_quality_issues", []),
        suspicious_response_patterns=insights_data.get("suspicious_response_patterns", []),
        recommendations=insights_data.get("recommendations", []),
        generated_at=datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC"),
        model_used=model_name
    )

    # Persist in DB
    db_manager.surveys.update_one(
        {"survey_id": survey_id},
        {"$set": {"ai_insights": response_payload.dict()}}
    )

    return response_payload


@router.post("/surveys/{survey_id}/report", response_model=AIReportResponse)
async def generate_survey_report(survey_id: str):
    """Generates an executive survey validation report."""
    survey = db_manager.surveys.find_one({"survey_id": survey_id})
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found")

    summary = survey.get("summary")
    if not summary:
        raise HTTPException(status_code=400, detail="Survey has not been analyzed yet.")

    summary_stats = {
        **summary,
        "survey_name": survey.get("name", "Survey Dataset"),
        "uploaded_at": survey.get("uploaded_at", "")
    }

    report = llm_service.generate_executive_report(summary_stats)

    return AIReportResponse(
        survey_id=survey_id,
        survey_name=survey.get("name", "Survey Dataset"),
        executive_summary=report.get("executive_summary", ""),
        methodology_overview=report.get("methodology_overview", ""),
        data_quality_breakdown=summary,
        critical_findings=report.get("critical_findings", []),
        actionable_recommendations=report.get("actionable_recommendations", []),
        generated_at=datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")
    )


@router.get("/surveys/{survey_id}/export")
async def export_full_survey_report(survey_id: str):
    """Exports a full downloadable JSON package containing results, rules, and AI report."""
    survey = db_manager.surveys.find_one({"survey_id": survey_id})
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found")

    summary = survey.get("summary", {})
    responses = list(db_manager.validation_results.find({"survey_id": survey_id}))
    rules = list(db_manager.rules.find())
    ai_insights = survey.get("ai_insights", {})

    for r in responses:
        if "_id" in r:
            r["_id"] = str(r["_id"])
    for r in rules:
        if "_id" in r:
            r["_id"] = str(r["_id"])

    payload = report_service.generate_full_export_payload(
        survey=survey,
        summary=summary,
        responses=responses,
        rules=rules,
        ai_report=ai_insights
    )
    return payload
