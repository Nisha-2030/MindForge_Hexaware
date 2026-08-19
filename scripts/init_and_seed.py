"""
Initializes database, generates synthetic data if missing, and runs the baseline validation pass.
"""

import os
import sys
import pandas as pd

# Add project root to sys.path
root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, root_dir)

from backend.app.core.database import engine, Base, SessionLocal
from backend.app.services.ingestion_service import ingestion_pipeline_service
from backend.app.api.routes import get_integrity_rules
from scripts.generate_demo_data import generate_plfs_datasets

def init_system():
    print("Step 1: Creating database schema...")
    Base.metadata.create_all(bind=engine)

    data_dir = os.path.join(root_dir, "data")
    curr_csv = os.path.join(data_dir, "plfs_current_2026.csv")
    
    if not os.path.exists(curr_csv):
        print("Step 2: Generating synthetic PLFS data...")
        generate_plfs_datasets(data_dir)
    else:
        print("Step 2: Synthetic PLFS data already exists.")

    print("Step 3: Populating default integrity rules & executing baseline validation pass...")
    db = SessionLocal()
    try:
        # Pre-seed integrity rules
        get_integrity_rules(db)
        
        # Run validation pass on the 2026 dataset
        df = pd.read_csv(curr_csv)
        res = ingestion_pipeline_service.run_full_validation_pipeline(
            df=df,
            db=db,
            job_id="VAL_INIT_DEMO_2026",
            survey_id="PLFS",
            round_name="Round-82",
            run_by="System Initializer"
        )
        print(f"Validation Pass Completed Successfully!")
        print(f"  Total records validated: {res['total_records']}")
        print(f"  Flagged potential anomalies: {res['flagged_records']}")
        print(f"  High-risk records: {res['high_risk_records']}")
        print(f"  Overall Data Quality Score: {res['data_quality_score']}%")
    finally:
        db.close()

if __name__ == "__main__":
    init_system()
