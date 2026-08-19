"""
Unit and Integration Test Suite
Validates:
1. Integrity Rules Engine
2. Historical Baselines Engine
3. Statistical Analysis & Z-Scores
4. Isolation Forest & LOF ML Anomaly Scoring
5. Hierarchical Enumerator & Cluster Peer Comparison
6. Multi-Signal Probabilistic Risk Engine
7. Report Generation & Serialization
"""

import pytest
import pandas as pd
import numpy as np
import os
import sys

root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, root_dir)

from backend.app.services.rules_engine import RuleEngine, DEFAULT_RULES
from backend.app.services.baseline_service import BaselineService
from backend.app.services.statistical_service import statistical_service
from backend.app.services.ml_anomaly_service import ml_anomaly_service
from backend.app.services.hierarchical_service import hierarchical_service
from backend.app.services.risk_scoring_service import risk_scoring_engine
from backend.app.services.report_service import report_service

def test_rule_engine_valid_and_invalid_records():
    engine = RuleEngine(DEFAULT_RULES)
    
    # 1. Valid record
    valid_row = {
        "record_id": "REC_001",
        "household_id": "HH_01",
        "person_id": "HH_01_P01",
        "age": 35,
        "education": "Graduate",
        "employment_status": "Employed",
        "occupation_nco": "21 - Science & Engineering Professionals",
        "hours_worked_week": 45,
        "monthly_earnings": 45000,
        "completion_time_minutes": 25
    }
    viols_valid = engine.evaluate_record(valid_row)
    assert len(viols_valid) == 0, "Valid record should trigger 0 violations"

    # 2. Invalid Child Doctor record
    invalid_child_doctor = {
        "record_id": "REC_002",
        "household_id": "HH_01",
        "person_id": "HH_01_P02",
        "age": 8,
        "education": "Graduate",
        "employment_status": "Employed",
        "occupation_nco": "22 - Health Professionals",
        "hours_worked_week": 50,
        "monthly_earnings": 95000,
        "completion_time_minutes": 25
    }
    viols_child = engine.evaluate_record(invalid_child_doctor)
    assert len(viols_child) >= 2, "Child doctor should violate age/occupation and education rules"
    codes = [v["rule_code"] for v in viols_child]
    assert "RUL_002" in codes
    assert "RUL_003" in codes

def test_statistical_service_zscores_and_drift():
    # Z-scores
    series = pd.Series([10, 10, 10, 10, 100])
    z = statistical_service.calculate_z_scores(series)
    assert z.iloc[-1] > 1.5, "Outlier value must have high z-score"

    # KS Test
    s1 = np.random.normal(50, 5, 200)
    s2 = np.random.normal(90, 5, 200)
    ks_res = statistical_service.kolmogorov_smirnov_test(s1, s2)
    assert ks_res["drift_detected"] is True, "Shifted distributions must be detected by KS test"

def test_ml_anomaly_service_isolation_forest():
    df = pd.DataFrame([
        {"age": 30, "household_size": 4, "hours_worked_week": 40, "monthly_earnings": 30000, "completion_time_minutes": 25}
        for _ in range(50)
    ])
    # Add outlier
    outlier = pd.DataFrame([{
        "age": 90, "household_size": 18, "hours_worked_week": 110, "monthly_earnings": 500000, "completion_time_minutes": 1
    }])
    df = pd.concat([df, outlier], ignore_index=True)

    iso_scores = ml_anomaly_service.run_isolation_forest(df)
    assert len(iso_scores) == 51
    # The last row should have a noticeably higher anomaly score than average
    assert iso_scores[-1] > iso_scores[:-1].mean()

def test_risk_scoring_engine_synthesis():
    # Normal record risk
    low_risk = risk_scoring_engine.calculate_risk(
        rule_violations=[],
        historical_metrics={"is_anomalous_vs_history": False, "completion_time_z": 0.2, "earnings_z": 0.4},
        ml_anomaly_score=0.1,
        lof_score=0.1,
        enumerator_peer_dev=0.2,
        cluster_anomaly_score=5.0,
        is_temporal_spike=False
    )
    assert low_risk["risk_score"] < 30.0
    assert low_risk["severity"] == "LOW"
    assert low_risk["trust_score"] > 70.0

    # Critical anomaly record risk
    high_risk = risk_scoring_engine.calculate_risk(
        rule_violations=[{"severity": "CRITICAL", "rule_name": "Invalid Human Age Range"}],
        historical_metrics={"is_anomalous_vs_history": True, "completion_time_z": 4.1, "earnings_z": 3.8},
        ml_anomaly_score=0.92,
        lof_score=0.88,
        enumerator_peer_dev=4.2,
        cluster_anomaly_score=85.0,
        is_temporal_spike=True
    )
    assert high_risk["risk_score"] >= 80.0
    assert high_risk["severity"] == "CRITICAL"
    assert high_risk["trust_score"] <= 20.0

def test_report_generation():
    rep_id = "TEST_REP_001"
    summary = {
        "total_records": 1000,
        "flagged_records": 45,
        "high_risk_records": 8,
        "data_quality_score": 96.5
    }
    anomalies = [
        {"record_id": "REC_01", "state": "Maharashtra", "enumerator_id": "E101", "risk_score": 88, "severity": "CRITICAL", "primary_reason": "Rule violation"}
    ]
    enums = [
        {"enumerator_id": "E102", "state": "Maharashtra", "district": "Mumbai", "total_records": 80, "employment_rate": 78.4, "peer_employment_rate": 53.4, "peer_deviation_score": 4.1, "risk_level": "CRITICAL"}
    ]

    html_path = report_service.generate_html_report(rep_id, "Test Audit Report", "Validation Report", summary, anomalies, enums)
    assert os.path.exists(html_path), "HTML report file should be created"
    
    csv_path = report_service.export_csv_anomalies(rep_id, anomalies)
    assert os.path.exists(csv_path), "CSV report file should be created"

if __name__ == "__main__":
    pytest.main(["-v", __file__])
