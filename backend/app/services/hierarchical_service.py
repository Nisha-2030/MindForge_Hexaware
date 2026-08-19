"""
Hierarchical Analytics Service
Implements:
1. Enumerator-level peer comparison and deviation scoring
2. Cluster / FSU level demographic drift analysis
3. Macro aggregate indicator comparison (Observed vs Expected)
4. Time-series temporal drift identification
"""

import pandas as pd
import numpy as np
from typing import Dict, Any, List
from backend.app.services.baseline_service import baseline_service
from backend.app.services.statistical_service import statistical_service

class HierarchicalService:
    @staticmethod
    def analyze_enumerators(df: pd.DataFrame) -> List[Dict[str, Any]]:
        """Calculates performance, peer deviation, and potential bias indicators per enumerator"""
        results = []
        if df.empty or "enumerator_id" not in df.columns:
            return results

        # Overall survey average employment rate
        overall_emp_rate = (df["employment_status"] == "Employed").mean()
        overall_mean_time = df["completion_time_minutes"].mean()
        overall_std_time = df["completion_time_minutes"].std() if df["completion_time_minutes"].std() > 0 else 5.0

        for enum_id, grp in df.groupby("enumerator_id"):
            tot = len(grp)
            emp_cnt = (grp["employment_status"] == "Employed").sum()
            emp_rate = emp_cnt / tot if tot > 0 else 0.0
            
            # Missingness check (empty/None fields)
            missing_cells = grp[["age", "education", "employment_status", "monthly_earnings"]].isna().sum().sum()
            missing_rate = (missing_cells / (tot * 4.0)) * 100.0

            avg_time = grp["completion_time_minutes"].mean()
            
            # Peer deviation z-score on employment rate
            peer_dev = (emp_rate - overall_emp_rate) / (np.sqrt(overall_emp_rate * (1 - overall_emp_rate) / tot) + 1e-5)
            
            # Velocity deviation (suspiciously fast)
            time_dev = (overall_mean_time - avg_time) / (overall_std_time + 1e-5)

            # Combined risk rating
            is_suspicious_bias = abs(peer_dev) > 3.0 or time_dev > 2.5 or emp_rate > 0.75

            risk_lvl = "LOW"
            if abs(peer_dev) > 3.5 or time_dev > 3.0:
                risk_lvl = "CRITICAL"
            elif abs(peer_dev) > 2.5 or time_dev > 2.0:
                risk_lvl = "HIGH"
            elif abs(peer_dev) > 1.8:
                risk_lvl = "MEDIUM"

            results.append({
                "enumerator_id": str(enum_id),
                "supervisor_id": str(grp["supervisor_id"].iloc[0]) if "supervisor_id" in grp.columns else "SUP_01",
                "state": str(grp["state"].iloc[0]) if "state" in grp.columns else "Unknown",
                "district": str(grp["district"].iloc[0]) if "district" in grp.columns else "Unknown",
                "total_records": int(tot),
                "employment_rate": round(float(emp_rate * 100.0), 2),
                "peer_employment_rate": round(float(overall_emp_rate * 100.0), 2),
                "avg_completion_time": round(float(avg_time), 1),
                "missing_rate": round(float(missing_rate), 2),
                "duplicate_rate": 0.0,
                "peer_deviation_score": round(float(peer_dev), 2),
                "velocity_deviation_score": round(float(time_dev), 2),
                "risk_level": risk_lvl,
                "status": "Potential Anomaly Requiring Review" if is_suspicious_bias else "Normal Activity"
            })

        return sorted(results, key=lambda x: abs(x["peer_deviation_score"]), reverse=True)

    @staticmethod
    def analyze_clusters(df: pd.DataFrame) -> List[Dict[str, Any]]:
        """Calculates cluster / FSU level metrics with approximate privacy-safe coordinates"""
        results = []
        if df.empty or "cluster_id" not in df.columns:
            return results

        # State approximate centroid coordinates for privacy-compliant visualization
        state_coords = {
            "Maharashtra": (19.7515, 75.7139),
            "Uttar Pradesh": (26.8467, 80.9462),
            "Tamil Nadu": (11.1271, 78.6569),
            "Karnataka": (15.3173, 75.7139),
            "West Bengal": (22.9868, 87.8550),
            "Gujarat": (22.2587, 71.1924),
            "Kerala": (10.8505, 76.2711),
            "Bihar": (25.0961, 85.3131),
            "Rajasthan": (27.0238, 74.2179),
            "Madhya Pradesh": (22.9734, 78.6569)
        }

        overall_emp_rate = (df["employment_status"] == "Employed").mean()

        for clu_id, grp in df.groupby("cluster_id"):
            tot = len(grp)
            st = str(grp["state"].iloc[0]) if "state" in grp.columns else "Maharashtra"
            dist = str(grp["district"].iloc[0]) if "district" in grp.columns else "Unknown"
            stratum = str(grp["stratum"].iloc[0]) if "stratum" in grp.columns else "Rural"
            
            emp_rate = (grp["employment_status"] == "Employed").sum() / tot if tot > 0 else 0.0
            pg_rate = (grp["education"] == "Post Graduate & Above").sum() / tot if tot > 0 else 0.0
            
            # High-tech IT cluster anomaly detection
            it_rate = (grp["industry_nic"] == "62 - Computer Programming & IT").sum() / tot if tot > 0 else 0.0

            shift_score = abs(emp_rate - overall_emp_rate) * 100.0
            if it_rate > 0.4 and stratum == "Rural":
                shift_score += 45.0 # Severe demographic contradiction

            risk_lvl = "LOW"
            if shift_score > 35.0:
                risk_lvl = "CRITICAL"
            elif shift_score > 25.0:
                risk_lvl = "HIGH"
            elif shift_score > 15.0:
                risk_lvl = "MEDIUM"

            # Add jitter to state coordinates for non-identifying district display
            base_lat, base_lng = state_coords.get(st, (20.5937, 78.9629))
            lat_jitter = ((hash(clu_id) % 100) / 100.0 - 0.5) * 1.5
            lng_jitter = ((hash(dist) % 100) / 100.0 - 0.5) * 1.5

            results.append({
                "cluster_id": str(clu_id),
                "state": st,
                "district": dist,
                "stratum": stratum,
                "total_households": int(grp["household_id"].nunique()) if "household_id" in grp.columns else int(tot // 3),
                "total_records": int(tot),
                "employment_rate": round(float(emp_rate * 100.0), 2),
                "higher_education_rate": round(float(pg_rate * 100.0), 2),
                "it_sector_rate": round(float(it_rate * 100.0), 2),
                "distribution_shift_score": round(float(shift_score), 2),
                "cluster_anomaly_score": round(float(min(shift_score * 1.8, 100.0)), 2),
                "risk_level": risk_lvl,
                "latitude": round(base_lat + lat_jitter, 4),
                "longitude": round(base_lng + lng_jitter, 4)
            })

        return sorted(results, key=lambda x: x["cluster_anomaly_score"], reverse=True)

    @staticmethod
    def compute_aggregate_metrics(df: pd.DataFrame) -> List[Dict[str, Any]]:
        """Calculates state and district aggregate indicators vs historical baselines"""
        aggregates = []
        if df.empty or "state" not in df.columns:
            return aggregates

        for st, grp in df.groupby("state"):
            tot = len(grp)
            emp_cnt = (grp["employment_status"] == "Employed").sum()
            lf_cnt = grp["employment_status"].isin(["Employed", "Unemployed"]).sum()

            wpr_obs = (emp_cnt / tot) * 100.0 if tot > 0 else 52.0
            lfpr_obs = (lf_cnt / tot) * 100.0 if tot > 0 else 56.0
            ur_obs = ((lf_cnt - emp_cnt) / lf_cnt) * 100.0 if lf_cnt > 0 else 6.0
            avg_wage = float(grp[grp["employment_status"] == "Employed"]["monthly_earnings"].mean()) if emp_cnt > 0 else 24000.0

            hist_norm = baseline_service.get_state_norm(st)
            wpr_exp = hist_norm.get("wpr", 0.54) * 100.0
            wage_exp = hist_norm.get("avg_earnings", 26000.0)

            wpr_dev = wpr_obs - wpr_exp
            z_wpr = wpr_dev / 4.0

            risk_lvl = "NORMAL"
            if abs(z_wpr) > 3.0:
                risk_lvl = "CRITICAL"
            elif abs(z_wpr) > 2.0:
                risk_lvl = "ELEVATED"

            aggregates.append({
                "level": "State",
                "entity_name": st,
                "indicator": "Worker Population Ratio (WPR)",
                "period": "2026-H1",
                "observed_value": round(wpr_obs, 2),
                "expected_value": round(wpr_exp, 2),
                "deviation": round(wpr_dev, 2),
                "z_score": round(z_wpr, 2),
                "risk_level": risk_lvl
            })

        return aggregates

    @staticmethod
    def compute_temporal_trends(df: pd.DataFrame) -> List[Dict[str, Any]]:
        """Calculates month-by-month trajectory with expected bands and spike identification"""
        monthly_data = []
        if df.empty or "month" not in df.columns:
            return monthly_data

        months = sorted(df["month"].unique())
        for m in months:
            m_grp = df[df["month"] == m]
            tot = len(m_grp)
            emp_cnt = (m_grp["employment_status"] == "Employed").sum()
            wpr = (emp_cnt / tot) * 100.0 if tot > 0 else 52.0
            avg_wage = float(m_grp[m_grp["employment_status"] == "Employed"]["monthly_earnings"].mean()) if emp_cnt > 0 else 25000.0

            # Normal baseline expectation is ~53.5%
            expected_wpr = 53.5
            upper_band = 58.0
            lower_band = 48.0
            is_anomaly = wpr > upper_band or wpr < lower_band

            monthly_data.append({
                "month": int(m),
                "month_name": f"2026-M{m:02d}",
                "records_count": int(tot),
                "observed_wpr": round(wpr, 2),
                "expected_wpr": expected_wpr,
                "upper_band": upper_band,
                "lower_band": lower_band,
                "avg_wage": round(avg_wage, 2),
                "is_anomalous": bool(is_anomaly),
                "anomaly_label": "Significant Temporal Spike" if is_anomaly else "Normal Trajectory"
            })

        return monthly_data

hierarchical_service = HierarchicalService()
