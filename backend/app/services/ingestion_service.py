"""
Ingestion & Validation Pipeline Orchestration Service
Executes the full pipeline:
PLFS Raw Ingestion -> Cleaning & Standardization -> Integrity Rules
-> Historical Baselines -> Unsupervised ML (Isolation Forest + LOF)
-> Enumerator & Cluster Analytics -> Aggregate & Temporal Analytics
-> Multi-Signal Probabilistic Risk Scoring -> Explainable AI Summary
"""

import os
import uuid
import time
import pandas as pd
import numpy as np
from datetime import datetime
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session

from backend.app.models.schema import (
    ValidationRun, AnomalyFlag, Enumerator, Cluster, AggregateMetric, AuditLog, SurveyRecord
)
from backend.app.services.rules_engine import rule_engine
from backend.app.services.baseline_service import baseline_service
from backend.app.services.statistical_service import statistical_service
from backend.app.services.ml_anomaly_service import ml_anomaly_service
from backend.app.services.hierarchical_service import hierarchical_service
from backend.app.services.risk_scoring_service import risk_scoring_engine
from backend.app.services.explainability_service import explainability_service

class IngestionPipelineService:
    @staticmethod
    def load_file_to_dataframe(file_path: str) -> pd.DataFrame:
        ext = os.path.splitext(file_path)[1].lower()
        if ext == ".csv":
            return pd.read_csv(file_path)
        elif ext in [".xlsx", ".xls"]:
            return pd.read_excel(file_path)
        elif ext == ".json":
            import json
            with open(file_path, "r", encoding="utf-8") as f:
                content = json.load(f)
            if isinstance(content, list):
                return pd.DataFrame(content)
            elif isinstance(content, dict):
                # If wrapped in 'records' or 'data' key
                for k in ["records", "data", "rows"]:
                    if k in content and isinstance(content[k], list):
                        return pd.DataFrame(content[k])
                return pd.DataFrame([content])
            return pd.read_json(file_path)
        else:
            raise ValueError(f"Unsupported file format: {ext}")

    @staticmethod
    def run_full_validation_pipeline(
        df: pd.DataFrame,
        db: Session,
        job_id: str,
        survey_id: str = "PLFS",
        round_name: str = "Round-82",
        run_by: str = "Supervisor"
    ) -> Dict[str, Any]:
        start_time = time.time()
        
        # 1. Update Validation Run record
        val_run = db.query(ValidationRun).filter(ValidationRun.job_id == job_id).first()
        if not val_run:
            val_run = ValidationRun(
                job_id=job_id,
                survey_id=survey_id,
                round_name=round_name,
                status="PROCESSING",
                run_by=run_by
            )
            db.add(val_run)
            db.commit()

        val_run.status = "PROCESSING"
        val_run.progress_percentage = 15.0
        db.commit()

        total_records = len(df)
        val_run.total_records = total_records

        # 2. Rule Evaluation
        val_run.progress_percentage = 30.0
        db.commit()
        rule_violations_map = rule_engine.evaluate_dataframe(df)

        # 3. Machine Learning Scores
        val_run.progress_percentage = 50.0
        db.commit()
        iso_scores = ml_anomaly_service.run_isolation_forest(df)
        lof_scores = ml_anomaly_service.run_local_outlier_factor(df)
        pca_coords = ml_anomaly_service.compute_pca_coordinates(df)

        # 4. Hierarchical Analytics
        val_run.progress_percentage = 70.0
        db.commit()
        enum_analytics = hierarchical_service.analyze_enumerators(df)
        enum_map = {e["enumerator_id"]: e for e in enum_analytics}

        cluster_analytics = hierarchical_service.analyze_clusters(df)
        cluster_map = {c["cluster_id"]: c for c in cluster_analytics}

        aggregate_metrics = hierarchical_service.compute_aggregate_metrics(df)
        temporal_trends = hierarchical_service.compute_temporal_trends(df)
        temp_spike_months = {t["month"] for t in temporal_trends if t.get("is_anomalous")}

        # 5. Record-by-Record Risk Synthesis & Storage
        val_run.progress_percentage = 85.0
        db.commit()

        anomalies_to_add = []
        flagged_count = 0
        high_risk_count = 0

        for idx, row in df.iterrows():
            row_dict = row.to_dict()
            rec_id = str(row_dict.get("record_id", f"REC_{idx}"))
            enum_id = str(row_dict.get("enumerator_id", "UNKNOWN"))
            clu_id = str(row_dict.get("cluster_id", "UNKNOWN"))
            st = str(row_dict.get("state", "Unknown"))
            dist = str(row_dict.get("district", "Unknown"))
            month = int(row_dict.get("month", 1))

            viols = rule_violations_map.get(rec_id, [])
            hist = baseline_service.compare_record_against_baseline(row_dict)
            iso_s = float(iso_scores[idx]) if idx < len(iso_scores) else 0.0
            lof_s = float(lof_scores[idx]) if idx < len(lof_scores) else 0.0

            enum_info = enum_map.get(enum_id, {})
            enum_peer_dev = float(enum_info.get("peer_deviation_score", 0.0))

            clu_info = cluster_map.get(clu_id, {})
            clu_score = float(clu_info.get("cluster_anomaly_score", 0.0))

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

            # Determine primary anomaly reason and category
            r_score = risk_res["risk_score"]
            if r_score >= 31.0 or len(viols) > 0:
                flagged_count += 1
                if r_score >= 61.0:
                    high_risk_count += 1

                cat = "Rule Violation" if viols else ("Historical Deviation" if hist.get("is_anomalous_vs_history") else ("ML Anomaly" if iso_s > 0.65 else "Hierarchical Deviation"))
                
                # Compose primary reason
                if viols:
                    primary_reason = f"Violated rule: {viols[0]['rule_name']}"
                elif hist.get("is_anomalous_vs_history"):
                    primary_reason = f"Historical wage/time deviation (z={hist.get('completion_time_z',0)})"
                elif abs(enum_peer_dev) > 3.0:
                    primary_reason = f"Enumerator peer deviation (z={enum_peer_dev:.1f})"
                elif clu_score > 35.0:
                    primary_reason = f"Cluster demographic shift (score={clu_score:.1f})"
                elif iso_s > 0.65:
                    primary_reason = f"Unsupervised ML Outlier (Score: {iso_s:.2f})"
                else:
                    primary_reason = "Multivariate statistical deviation"

                evidence = {
                    "risk_score": r_score,
                    "trust_score": risk_res["trust_score"],
                    "severity": risk_res["severity"],
                    "breakdown": risk_res["breakdown"],
                    "rule_violations": viols,
                    "historical_metrics": hist,
                    "ml_scores": {"isolation_forest": round(iso_s, 3), "lof": round(lof_s, 3)},
                    "enumerator_peer_dev": enum_peer_dev,
                    "cluster_anomaly_score": clu_score,
                    "pca_coords": pca_coords[idx] if idx < len(pca_coords) else {}
                }

                explanation = explainability_service.generate_record_explanation(
                    record_id=rec_id,
                    record_data=row_dict,
                    evidence=evidence
                )

                anomaly_flag = AnomalyFlag(
                    validation_job_id=job_id,
                    record_id=rec_id,
                    state=st,
                    district=dist,
                    cluster_id=clu_id,
                    enumerator_id=enum_id,
                    risk_score=r_score,
                    trust_score=risk_res["trust_score"],
                    severity=risk_res["severity"],
                    anomaly_category=cat,
                    primary_reason=primary_reason,
                    ai_explanation=explanation,
                    evidence_json=evidence,
                    status="REVIEW"
                )
                anomalies_to_add.append(anomaly_flag)

        # Batch insert anomaly flags
        if anomalies_to_add:
            db.bulk_save_objects(anomalies_to_add)
            db.commit()

        # Update Enumerators Table
        for e in enum_analytics:
            enum_obj = db.query(Enumerator).filter(Enumerator.enumerator_id == e["enumerator_id"]).first()
            if not enum_obj:
                enum_obj = Enumerator(enumerator_id=e["enumerator_id"])
                db.add(enum_obj)
            enum_obj.supervisor_id = e["supervisor_id"]
            enum_obj.state = e["state"]
            enum_obj.district = e["district"]
            enum_obj.total_records = e["total_records"]
            enum_obj.anomaly_rate = e["employment_rate"]
            enum_obj.avg_completion_time = e["avg_completion_time"]
            enum_obj.peer_deviation_score = e["peer_deviation_score"]
            enum_obj.risk_level = e["risk_level"]
            enum_obj.status = e["status"]

        # Update Clusters Table
        for c in cluster_analytics:
            clu_obj = db.query(Cluster).filter(Cluster.cluster_id == c["cluster_id"]).first()
            if not clu_obj:
                clu_obj = Cluster(cluster_id=c["cluster_id"])
                db.add(clu_obj)
            clu_obj.state = c["state"]
            clu_obj.district = c["district"]
            clu_obj.stratum = c["stratum"]
            clu_obj.total_households = c["total_households"]
            clu_obj.total_records = c["total_records"]
            clu_obj.anomaly_rate = c["employment_rate"]
            clu_obj.distribution_shift_score = c["distribution_shift_score"]
            clu_obj.cluster_anomaly_score = c["cluster_anomaly_score"]
            clu_obj.risk_level = c["risk_level"]
            clu_obj.latitude = c["latitude"]
            clu_obj.longitude = c["longitude"]

        # Update Aggregate Metrics Table
        for agg in aggregate_metrics:
            agg_obj = db.query(AggregateMetric).filter(
                AggregateMetric.entity_name == agg["entity_name"],
                AggregateMetric.indicator == agg["indicator"]
            ).first()
            if not agg_obj:
                agg_obj = AggregateMetric(
                    level=agg["level"],
                    entity_name=agg["entity_name"],
                    indicator=agg["indicator"]
                )
                db.add(agg_obj)
            agg_obj.period = agg["period"]
            agg_obj.observed_value = agg["observed_value"]
            agg_obj.expected_value = agg["expected_value"]
            agg_obj.deviation = agg["deviation"]
            agg_obj.z_score = agg["z_score"]
            agg_obj.risk_level = agg["risk_level"]

        # Finalize Validation Run
        elapsed_sec = round(time.time() - start_time, 2)
        quality_score = max(round(100.0 - ((flagged_count / max(total_records, 1)) * 100.0 * 0.75), 1), 0.0)

        val_run.flagged_records = flagged_count
        val_run.high_risk_records = high_risk_count
        val_run.normal_records = total_records - flagged_count
        val_run.data_quality_score = quality_score
        val_run.status = "COMPLETED"
        val_run.progress_percentage = 100.0
        val_run.execution_time_seconds = elapsed_sec
        val_run.completed_at = datetime.utcnow()

        # Audit Log
        audit = AuditLog(
            username=run_by,
            action="VALIDATION_RUN_COMPLETED",
            dataset=f"{survey_id}_{round_name}",
            details=f"Validated {total_records} records in {elapsed_sec}s. Flagged {flagged_count} records ({high_risk_count} high-risk). Quality Score: {quality_score}%"
        )
        db.add(audit)
        db.commit()

        return {
            "job_id": job_id,
            "status": "COMPLETED",
            "total_records": total_records,
            "flagged_records": flagged_count,
            "high_risk_records": high_risk_count,
            "normal_records": total_records - flagged_count,
            "data_quality_score": quality_score,
            "execution_time_seconds": elapsed_sec
        }

ingestion_pipeline_service = IngestionPipelineService()
