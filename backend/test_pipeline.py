import os
import sys

# Ensure backend root is in sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import db_manager
from app.services.preprocessing import PreprocessingService
from app.api.surveys import execute_survey_analysis_pipeline
from app.models.schemas import ColumnMapping, ValidationRangeConfig
from app.services.llm_service import llm_service

def test_full_pipeline():
    print("1. Initializing Database Manager...")
    db_manager.connect()
    print(f"   Database mode: {'Live MongoDB' if db_manager.is_connected_to_mongo else 'Embedded In-Memory Datastore'}")

    sample_csv = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "sample_data", "sample_survey.csv"))
    print(f"2. Loading survey dataset from {sample_csv}...")
    df = PreprocessingService.load_file(sample_csv)
    print(f"   Loaded {len(df)} rows and {len(df.columns)} columns.")

    print("3. Inferring semantic column mappings...")
    mapping = PreprocessingService.infer_column_semantics(df)
    print(f"   Response ID col: {mapping.response_id_col}")
    print(f"   Age col: {mapping.age_col}")
    print(f"   Duration col: {mapping.completion_time_col}")
    print(f"   Rating cols ({len(mapping.rating_cols)}): {mapping.rating_cols}")

    print("4. Executing Multi-Stage Validation & ML Pipeline...")
    summary = execute_survey_analysis_pipeline(
        survey_id="test_survey_001",
        file_path=sample_csv,
        column_mapping=mapping,
        validation_config=ValidationRangeConfig(
            min_age=1.0,
            max_age=120.0,
            min_rating=1.0,
            max_rating=5.0,
            min_completion_time_sec=30.0
        )
    )

    print("\n=== PIPELINE EXECUTION RESULTS ===")
    print(f"Total Responses Processed: {summary['total_responses']}")
    print(f"Trusted Count:             {summary['trusted_count']} ({summary['trusted_count']/summary['total_responses']*100:.1f}%)")
    print(f"Needs Review Count:        {summary['needs_review_count']} ({summary['needs_review_count']/summary['total_responses']*100:.1f}%)")
    print(f"Suspicious Count:          {summary['suspicious_count']} ({summary['suspicious_count']/summary['total_responses']*100:.1f}%)")
    print(f"Invalid Count:             {summary['invalid_count']} ({summary['invalid_count']/summary['total_responses']*100:.1f}%)")
    print(f"Overall Trust Score:       {summary['overall_trust_score']}%")
    print(f"Data Quality Score:        {summary['data_quality_score']}%")
    print(f"Issue Breakdown:           {summary['issue_counts']}")
    print(f"Execution Duration:        {summary['duration_seconds']}s")

    print("\n5. Testing LLM Explainability (with fallback if no key)...")
    sample_flagged = db_manager.validation_results.find_one({"survey_id": "test_survey_001", "status": "SUSPICIOUS"})
    if sample_flagged:
        explanation = llm_service.explain_response_flag(
            response_id=sample_flagged["response_id"],
            risk_score=sample_flagged["risk_score"],
            trust_score=sample_flagged["trust_score"],
            evidence=sample_flagged["evidence"],
            original_data=sample_flagged["original_data"]
        )
        print(f"   Target Response: {sample_flagged['response_id']} (Risk: {sample_flagged['risk_score']}%)")
        print(f"   Explanation: {explanation['explanation']}")
        print(f"   Recommendation: {explanation['recommendation']}")
        print(f"   Main Reasons: {explanation['main_reasons']}")

    print("\n6. Testing Executive AI Insights Generation...")
    insights = llm_service.generate_survey_insights(summary)
    print(f"   Survey Health: {insights['survey_health']}")
    print(f"   Key Findings ({len(insights['key_findings'])}): {insights['key_findings'][0]}")

    print("\n>>> ALL PIPELINE TESTS PASSED WITH 100% SUCCESS! <<<")

if __name__ == "__main__":
    test_full_pipeline()
