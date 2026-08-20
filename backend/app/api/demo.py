import os
from datetime import datetime
from fastapi import APIRouter, HTTPException
from app.database import db_manager
from app.models.schemas import ColumnMapping, ValidationRangeConfig
from app.services.preprocessing import PreprocessingService
from app.api.surveys import execute_survey_analysis_pipeline
from app.utils.generate_sample_data import generate_realistic_survey_data

router = APIRouter()

DEMO_SURVEY_ID = "demo_student_satisfaction"
SAMPLE_DATA_PATH = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "..", "..", "sample_data", "sample_survey.csv")
)

def ensure_demo_data_exists() -> str:
    """Ensures sample survey CSV exists on disk, generating if missing."""
    if not os.path.exists(SAMPLE_DATA_PATH):
        os.makedirs(os.path.dirname(SAMPLE_DATA_PATH), exist_ok=True)
        generate_realistic_survey_data(SAMPLE_DATA_PATH, 1050)
    return SAMPLE_DATA_PATH

@router.post("/demo/load")
async def load_demo_survey():
    """Loads and analyzes the realistic Student Satisfaction Survey demo dataset."""
    file_path = ensure_demo_data_exists()
    df = PreprocessingService.load_file(file_path)

    metadata = PreprocessingService.get_dataset_metadata(df)
    suggested_mappings = PreprocessingService.infer_column_semantics(df)

    # Upsert survey record
    survey_doc = {
        "survey_id": DEMO_SURVEY_ID,
        "name": "Student Satisfaction & Campus Experience Survey",
        "filename": "sample_survey.csv",
        "file_path": file_path,
        "uploaded_at": datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC"),
        "file_size_bytes": os.path.getsize(file_path),
        "total_responses": len(df),
        "columns": metadata["columns"],
        "column_mapping": suggested_mappings.dict(),
        "is_analyzed": False,
        "summary": None
    }

    db_manager.surveys.update_one(
        {"survey_id": DEMO_SURVEY_ID},
        {"$set": survey_doc},
        upsert=True
    )

    # Execute full analysis pipeline
    summary = execute_survey_analysis_pipeline(
        survey_id=DEMO_SURVEY_ID,
        file_path=file_path,
        column_mapping=suggested_mappings,
        validation_config=ValidationRangeConfig(
            min_age=1.0,
            max_age=120.0,
            min_rating=1.0,
            max_rating=5.0,
            min_completion_time_sec=30.0
        )
    )

    return {
        "status": "success",
        "message": "Demo Survey loaded and analyzed successfully!",
        "survey_id": DEMO_SURVEY_ID,
        "summary": summary
    }

@router.get("/demo/status")
async def get_demo_status():
    """Checks if demo survey is currently loaded in DB."""
    survey = db_manager.surveys.find_one({"survey_id": DEMO_SURVEY_ID})
    return {
        "is_loaded": bool(survey and survey.get("is_analyzed")),
        "survey_id": DEMO_SURVEY_ID,
        "summary": survey.get("summary") if survey else None
    }
