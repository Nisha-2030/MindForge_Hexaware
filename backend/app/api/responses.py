from typing import Dict, List, Any, Optional
from fastapi import APIRouter, HTTPException, Query
from app.database import db_manager
from app.services.llm_service import llm_service

router = APIRouter()

@router.get("/surveys/{survey_id}/responses")
async def get_survey_responses(
    survey_id: str,
    status: Optional[str] = Query(None, description="Filter by status: TRUSTED, NEEDS REVIEW, SUSPICIOUS, INVALID"),
    issue: Optional[str] = Query(None, description="Filter by issue type: Duplicate, Anomaly, Fast Completion, Straight-line, Rule"),
    search: Optional[str] = Query(None, description="Search by Response ID"),
    sort_by: Optional[str] = Query("risk_score", description="Field to sort by: risk_score, trust_score, response_id"),
    sort_desc: Optional[bool] = Query(True, description="Sort descending"),
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=500)
):
    """Retrieves paginated and filtered survey validation records."""
    query = {"survey_id": survey_id}

    if status and status.upper() != "ALL":
        query["status"] = status.upper()

    if search:
        query["response_id"] = {"$regex": search, "$options": "i"}

    # Fetch matching validation results
    cursor = db_manager.validation_results.find(query)
    all_results = list(cursor)

    # Filter by issue in memory if specified
    if issue and issue.lower() != "all":
        issue_lower = issue.lower()
        filtered = []
        for r in all_results:
            main_issue = str(r.get("main_issue", "")).lower()
            detected = [str(d).lower() for d in r.get("evidence", {}).get("detected_issues", [])]
            if issue_lower in main_issue or any(issue_lower in d for d in detected):
                filtered.append(r)
        all_results = filtered

    # Sort
    reverse = sort_desc
    all_results.sort(key=lambda x: (x.get(sort_by) is None, x.get(sort_by, 0)), reverse=reverse)

    total_count = len(all_results)
    start_idx = (page - 1) * limit
    paged_results = all_results[start_idx : start_idx + limit]

    # Convert Mongo ObjectIds if present
    for r in paged_results:
        if "_id" in r:
            r["_id"] = str(r["_id"])
        # Attach human review if exists
        rev = db_manager.reviews.find_one({"survey_id": survey_id, "response_id": r["response_id"]})
        if rev:
            if "_id" in rev:
                rev["_id"] = str(rev["_id"])
            r["review"] = rev

    return {
        "survey_id": survey_id,
        "total": total_count,
        "page": page,
        "limit": limit,
        "total_pages": (total_count + limit - 1) // limit if total_count else 1,
        "responses": paged_results
    }


@router.get("/surveys/{survey_id}/flagged")
async def get_flagged_responses(
    survey_id: str,
    issue: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=500)
):
    """Retrieves only flagged/problematic survey responses for triage."""
    query = {
        "survey_id": survey_id,
        "status": {"$in": ["NEEDS REVIEW", "SUSPICIOUS", "INVALID"]}
    }

    cursor = db_manager.validation_results.find(query)
    flagged = list(cursor)

    if issue and issue.lower() != "all":
        issue_lower = issue.lower()
        flagged = [
            r for r in flagged
            if issue_lower in str(r.get("main_issue", "")).lower()
            or any(issue_lower in str(d).lower() for d in r.get("evidence", {}).get("detected_issues", []))
        ]

    flagged.sort(key=lambda x: x.get("risk_score", 0), reverse=True)
    
    total_flagged = len(flagged)
    start_idx = (page - 1) * limit
    paged = flagged[start_idx : start_idx + limit]

    for r in paged:
        if "_id" in r:
            r["_id"] = str(r["_id"])
        rev = db_manager.reviews.find_one({"survey_id": survey_id, "response_id": r["response_id"]})
        if rev:
            if "_id" in rev:
                rev["_id"] = str(rev["_id"])
            r["review"] = rev

    # Calculate summary metrics for flagged top cards
    high_risk = sum(1 for r in flagged if r.get("risk_score", 0) >= 70)
    medium_risk = sum(1 for r in flagged if 30 <= r.get("risk_score", 0) < 70)
    dup_flags = sum(1 for r in flagged if r.get("evidence", {}).get("duplicate_similarity_score", 0) >= 85)
    ml_flags = sum(1 for r in flagged if r.get("evidence", {}).get("anomaly_score", 0) >= 65)
    behavioral_flags = sum(
        1 for r in flagged
        if r.get("evidence", {}).get("pattern_score", 0) >= 60
        or r.get("evidence", {}).get("completion_time_score", 0) >= 60
    )

    return {
        "survey_id": survey_id,
        "total_flagged": total_flagged,
        "stats": {
            "high_risk": high_risk,
            "medium_risk": medium_risk,
            "duplicate_flags": dup_flags,
            "ml_anomalies": ml_flags,
            "behavioral_anomalies": behavioral_flags
        },
        "page": page,
        "limit": limit,
        "total_pages": (total_flagged + limit - 1) // limit if total_flagged else 1,
        "responses": paged
    }


@router.get("/surveys/{survey_id}/responses/{response_id}")
async def get_response_detail(
    survey_id: str,
    response_id: str,
    regenerate_ai: bool = Query(False)
):
    """Retrieves full detail of a specific response with on-demand AI explanation."""
    resp = db_manager.validation_results.find_one({
        "survey_id": survey_id,
        "response_id": response_id
    })
    if not resp:
        raise HTTPException(status_code=404, detail=f"Response '{response_id}' not found in survey '{survey_id}'")

    if "_id" in resp:
        resp["_id"] = str(resp["_id"])

    # Generate or return cached AI explanation
    if not resp.get("explanation") or regenerate_ai:
        ai_exp = llm_service.explain_response_flag(
            response_id=resp["response_id"],
            risk_score=resp["risk_score"],
            trust_score=resp["trust_score"],
            evidence=resp.get("evidence", {}),
            original_data=resp.get("original_data", {})
        )
        resp["explanation"] = ai_exp.get("explanation")
        resp["recommendation"] = ai_exp.get("recommendation")
        resp["main_reasons"] = ai_exp.get("main_reasons", [])

        # Update in database for fast subsequent views
        db_manager.validation_results.update_one(
            {"survey_id": survey_id, "response_id": response_id},
            {"$set": {
                "explanation": resp["explanation"],
                "recommendation": resp["recommendation"],
                "main_reasons": resp["main_reasons"]
            }}
        )

    # Attach human review if exists
    rev = db_manager.reviews.find_one({"survey_id": survey_id, "response_id": response_id})
    if rev:
        if "_id" in rev:
            rev["_id"] = str(rev["_id"])
        resp["review"] = rev

    return resp
