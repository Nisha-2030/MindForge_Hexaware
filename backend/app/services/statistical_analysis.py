import pandas as pd
import numpy as np
from typing import Dict, List, Any, Tuple
from app.models.schemas import ColumnMapping

class StatisticalAnalysisService:
    @staticmethod
    def analyze_dataset_statistics(df: pd.DataFrame, mapping: ColumnMapping) -> Dict[str, Dict[str, float]]:
        """Computes IQR bounds, mean, and std for all numeric columns."""
        stats = {}
        candidate_cols = mapping.numerical_cols + ([mapping.age_col] if mapping.age_col else []) + ([mapping.completion_time_col] if mapping.completion_time_col else [])
        
        for col in candidate_cols:
            if col in df.columns and pd.api.types.is_numeric_dtype(df[col]):
                series = pd.to_numeric(df[col], errors='coerce').dropna()
                if len(series) >= 5:
                    q1 = float(series.quantile(0.25))
                    q3 = float(series.quantile(0.75))
                    iqr = q3 - q1
                    mean = float(series.mean())
                    std = float(series.std()) if float(series.std()) > 1e-6 else 1.0
                    
                    stats[col] = {
                        "q1": q1,
                        "q3": q3,
                        "iqr": iqr,
                        "lower_iqr": q1 - 1.5 * iqr,
                        "upper_iqr": q3 + 1.5 * iqr,
                        "mean": mean,
                        "std": std
                    }
        return stats

    @staticmethod
    def evaluate_response_outliers(row: Dict[str, Any], stats: Dict[str, Dict[str, float]]) -> Tuple[List[str], float]:
        """
        Evaluates whether numerical values in a single response are statistical outliers.
        Returns:
            - outlier_fields: List of column names that were extreme outliers
            - statistical_risk_score: float (0 - 100)
        """
        outlier_fields = []
        outlier_severities = []

        for col, col_stats in stats.items():
            val = row.get(col)
            if val is not None and not pd.isna(val):
                try:
                    num_val = float(val)
                    # Z-score check
                    z = abs((num_val - col_stats["mean"]) / col_stats["std"])
                    # IQR check
                    is_iqr_outlier = num_val < col_stats["lower_iqr"] or num_val > col_stats["upper_iqr"]

                    if z >= 3.0 or is_iqr_outlier:
                        outlier_fields.append(f"{col} (Z={z:.1f})")
                        outlier_severities.append(min(100.0, z * 25.0))
                except (ValueError, TypeError):
                    continue

        if not outlier_severities:
            return [], 0.0

        # Maximum outlier severity combined with count
        score = max(outlier_severities) * 0.7 + min(30.0, len(outlier_severities) * 15.0)
        return outlier_fields, min(100.0, score)
