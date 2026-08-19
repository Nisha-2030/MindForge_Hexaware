"""
Machine Learning & Statistical Validation Benchmark Evaluation
Evaluates the unsupervised anomaly detection pipeline against synthetic controlled injected anomalies.

Metrics:
- Precision
- Recall (Detection Rate)
- F1-Score
- False Positive Rate (FPR)
- Average Processing Latency (ms/record)

DISCLAIMER:
"Evaluation is based on synthetic test anomalies and does not represent real-world PLFS model accuracy."
"""

import os
import sys
import time
import pandas as pd
import numpy as np
from sklearn.metrics import precision_score, recall_score, f1_score, confusion_matrix

root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, root_dir)

from backend.app.services.rules_engine import rule_engine
from backend.app.services.baseline_service import baseline_service
from backend.app.services.ml_anomaly_service import ml_anomaly_service
from backend.app.services.hierarchical_service import hierarchical_service
from backend.app.services.risk_scoring_service import risk_scoring_engine

def evaluate_validation_pipeline():
    data_path = os.path.join(root_dir, "data", "plfs_current_2026.csv")
    if not os.path.exists(data_path):
        print("Dataset not found. Generating...")
        from scripts.generate_demo_data import generate_plfs_datasets
        generate_plfs_datasets(os.path.join(root_dir, "data"))

    print("Loading test dataset for evaluation...")
    df = pd.read_csv(data_path)
    
    # Ground truth: 1 for any injected anomaly, 0 for Normal
    y_true = (df["injected_anomaly_type"] != "Normal").astype(int).values
    total_samples = len(df)
    total_anomalies = int(y_true.sum())

    print(f"Total Test Records: {total_samples}")
    print(f"Controlled Injected Ground-Truth Anomalies: {total_anomalies}")

    start_time = time.time()

    # 1. Run Pipeline
    rule_viols = rule_engine.evaluate_dataframe(df)
    iso_scores = ml_anomaly_service.run_isolation_forest(df)
    lof_scores = ml_anomaly_service.run_local_outlier_factor(df)
    
    enum_analytics = hierarchical_service.analyze_enumerators(df)
    enum_map = {e["enumerator_id"]: e for e in enum_analytics}

    cluster_analytics = hierarchical_service.analyze_clusters(df)
    cluster_map = {c["cluster_id"]: c for c in cluster_analytics}

    temporal_trends = hierarchical_service.compute_temporal_trends(df)
    temp_spike_months = {t["month"] for t in temporal_trends if t.get("is_anomalous")}

    y_pred = []
    risk_scores = []

    for idx, row in df.iterrows():
        row_dict = row.to_dict()
        rec_id = str(row_dict.get("record_id", f"REC_{idx}"))
        enum_id = str(row_dict.get("enumerator_id", "UNKNOWN"))
        clu_id = str(row_dict.get("cluster_id", "UNKNOWN"))
        month = int(row_dict.get("month", 1))

        viols = rule_viols.get(rec_id, [])
        hist = baseline_service.compare_record_against_baseline(row_dict)
        iso_s = float(iso_scores[idx]) if idx < len(iso_scores) else 0.0
        lof_s = float(lof_scores[idx]) if idx < len(lof_scores) else 0.0

        enum_peer_dev = float(enum_map.get(enum_id, {}).get("peer_deviation_score", 0.0))
        clu_score = float(cluster_map.get(clu_id, {}).get("cluster_anomaly_score", 0.0))
        is_temp_spike = month in temp_spike_months

        risk_res = risk_scoring_engine.calculate_risk(
            rule_violations=viols,
            historical_metrics=hist,
            ml_anomaly_score=iso_s,
            lof_score=lof_s,
            enumerator_peer_dev=enum_peer_dev,
            cluster_anomaly_score=clu_score,
            is_temporal_spike=is_temp_spike
        )

        r_score = risk_res["risk_score"]
        risk_scores.append(r_score)
        # Predict anomaly if risk score >= 50 or rule violation present
        y_pred.append(1 if (r_score >= 50.0 or len(viols) > 0) else 0)

    elapsed = time.time() - start_time
    latency_per_record = (elapsed / total_samples) * 1000.0

    y_pred = np.array(y_pred)
    prec = precision_score(y_true, y_pred, zero_division=0)
    rec = recall_score(y_true, y_pred, zero_division=0)
    f1 = f1_score(y_true, y_pred, zero_division=0)

    tn, fp, fn, tp = confusion_matrix(y_true, y_pred).ravel()
    fpr = fp / (fp + tn) if (fp + tn) > 0 else 0.0

    print("\n========================================================")
    print("PLFS SURVEY INTELLIGENCE PLATFORM - MODEL EVALUATION")
    print("========================================================")
    print(f"Total Test Set Records:            {total_samples:,}")
    print(f"Injected Test Anomalies:           {total_anomalies:,}")
    print(f"True Positives (Detected):         {tp:,}")
    print(f"False Positives:                   {fp:,}")
    print(f"False Negatives:                   {fn:,}")
    print(f"True Negatives:                    {tn:,}")
    print("--------------------------------------------------------")
    print(f"Precision:                         {prec:.4f} ({prec*100:.2f}%)")
    print(f"Recall (Detection Rate):           {rec:.4f} ({rec*100:.2f}%)")
    print(f"F1-Score:                          {f1:.4f}")
    print(f"False Positive Rate (FPR):         {fpr:.4f} ({fpr*100:.2f}%)")
    print(f"Total Pipeline Latency:            {elapsed:.2f} seconds")
    print(f"Processing Velocity:               {latency_per_record:.2f} ms/record")
    print("========================================================")
    print("NOTE: Evaluation is based on synthetic test anomalies")
    print("and does not represent real-world PLFS model accuracy.")
    print("========================================================\n")

if __name__ == "__main__":
    evaluate_validation_pipeline()
