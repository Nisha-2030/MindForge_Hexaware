"""
Database Reset Script
Cleans all validation runs, anomaly flags, uploaded records, reviews, and reports.
Leaves a clean, fresh state ready for user upload/validation.
"""

import os
import sys

root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, root_dir)

from backend.app.core.database import SessionLocal, engine, Base
from backend.app.models.schema import (
    AnomalyFlag, ValidationRun, Review, Report, AuditLog,
    Enumerator, Cluster, AggregateMetric, SurveyRecord
)

def reset_database():
    db = SessionLocal()
    try:
        print("Clearing all flagged records, validation runs, reviews, and reports...")
        db.query(AnomalyFlag).delete()
        db.query(ValidationRun).delete()
        db.query(Review).delete()
        db.query(Report).delete()
        db.query(AuditLog).delete()
        db.query(Enumerator).delete()
        db.query(Cluster).delete()
        db.query(AggregateMetric).delete()
        db.query(SurveyRecord).delete()
        db.commit()
        print("Database successfully reset to a clean, empty state!")
    finally:
        db.close()

if __name__ == "__main__":
    reset_database()
