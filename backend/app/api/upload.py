import os
import uuid
import shutil
from datetime import datetime
from fastapi import APIRouter, UploadFile, File, HTTPException
from app.services.preprocessing import PreprocessingService
from app.models.schemas import SurveyUploadResponse
from app.database import db_manager

router = APIRouter()
UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "uploaded_surveys")
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/upload", response_model=SurveyUploadResponse)
async def upload_survey_file(file: UploadFile = File(...)):
    """Uploads a CSV or Excel survey dataset and extracts metadata & preview."""
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in [".csv", ".xlsx", ".xls"]:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file format: '{ext}'. Please upload a .csv or .xlsx survey file."
        )

    survey_id = f"survey_{uuid.uuid4().hex[:10]}"
    file_path = os.path.join(UPLOAD_DIR, f"{survey_id}_{file.filename}")

    try:
        # Save file to disk
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        file_size = os.path.getsize(file_path)
        if file_size == 0:
            os.remove(file_path)
            raise HTTPException(status_code=400, detail="Uploaded file is empty.")

        # Load and parse DataFrame
        df = PreprocessingService.load_file(file_path)
        if len(df) == 0:
            os.remove(file_path)
            raise HTTPException(status_code=400, detail="Survey dataset contains 0 rows.")

        metadata = PreprocessingService.get_dataset_metadata(df)
        suggested_mappings = PreprocessingService.infer_column_semantics(df)

        # Store survey record in DB
        survey_doc = {
            "survey_id": survey_id,
            "name": os.path.splitext(file.filename)[0].replace("_", " ").title(),
            "filename": file.filename,
            "file_path": file_path,
            "uploaded_at": datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC"),
            "file_size_bytes": file_size,
            "total_responses": len(df),
            "columns": metadata["columns"],
            "column_mapping": suggested_mappings.dict(),
            "is_analyzed": False,
            "summary": None
        }
        db_manager.surveys.insert_one(survey_doc)

        return SurveyUploadResponse(
            survey_id=survey_id,
            filename=file.filename,
            file_size_bytes=file_size,
            row_count=metadata["row_count"],
            column_count=metadata["column_count"],
            columns=metadata["columns"],
            detected_types=metadata["detected_types"],
            missing_counts=metadata["missing_counts"],
            preview_rows=metadata["preview_rows"],
            suggested_mappings=suggested_mappings
        )
    except Exception as e:
        if os.path.exists(file_path):
            try:
                os.remove(file_path)
            except Exception:
                pass
        raise HTTPException(status_code=500, detail=f"Failed to process survey file: {str(e)}")
