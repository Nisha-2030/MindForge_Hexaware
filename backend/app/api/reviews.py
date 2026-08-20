import uuid
from datetime import datetime
from typing import Dict, Any
from fastapi import APIRouter, HTTPException
from app.database import db_manager
from app.models.schemas import ReviewCreate, ReviewSchema, ResponseStatus

router = APIRouter()

@router.post("/responses/{response_id}/review")
async def submit_human_review(response_id: str, review_in: ReviewCreate):
    """Submits a human auditor's decision (TRUSTED, INVALID, NEEDS REVIEW)."""
    # Find matching validation response
    resp = db_manager.validation_results.find_one({"response_id": response_id})
    if not resp:
        raise HTTPException(status_code=404, detail=f"Response '{response_id}' not found")

    survey_id = resp.get("survey_id")
    review_id = f"rev_{uuid.uuid4().hex[:8]}"
    now_str = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")

    review_doc = {
        "review_id": review_id,
        "survey_id": survey_id,
        "response_id": response_id,
        "decision": review_in.decision.value,
        "reviewer": review_in.reviewer,
        "notes": review_in.notes or "",
        "timestamp": now_str
    }

    # Upsert review record
    db_manager.reviews.update_one(
        {"survey_id": survey_id, "response_id": response_id},
        {"$set": review_doc},
        upsert=True
    )

    # Update validation result status based on human decision
    db_manager.validation_results.update_one(
        {"survey_id": survey_id, "response_id": response_id},
        {"$set": {
            "status": review_in.decision.value,
            "human_reviewed": True,
            "last_review": review_doc
        }}
    )

    # Recompute survey summary counts
    all_res = list(db_manager.validation_results.find({"survey_id": survey_id}))
    total = len(all_res)
    t_cnt = sum(1 for r in all_res if r.get("status") == "TRUSTED")
    nr_cnt = sum(1 for r in all_res if r.get("status") == "NEEDS REVIEW")
    s_cnt = sum(1 for r in all_res if r.get("status") == "SUSPICIOUS")
    inv_cnt = sum(1 for r in all_res if r.get("status") == "INVALID")

    db_manager.surveys.update_one(
        {"survey_id": survey_id},
        {"$set": {
            "summary.trusted_count": t_cnt,
            "summary.needs_review_count": nr_cnt,
            "summary.suspicious_count": s_cnt,
            "summary.invalid_count": inv_cnt
        }}
    )

    return {
        "status": "success",
        "message": f"Response {response_id} marked as '{review_in.decision.value}' by {review_in.reviewer}.",
        "review": review_doc
    }
