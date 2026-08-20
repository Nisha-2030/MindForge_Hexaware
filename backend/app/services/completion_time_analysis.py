import pandas as pd
import numpy as np
from typing import Dict, List, Any, Tuple, Optional
from app.models.schemas import ColumnMapping

class CompletionTimeService:
    def __init__(self, min_threshold_seconds: float = 60.0):
        self.min_threshold_seconds = min_threshold_seconds

    def analyze_dataset_timing(self, df: pd.DataFrame, mapping: ColumnMapping) -> Optional[Dict[str, float]]:
        """Computes completion time distribution summary for the dataset."""
        col = mapping.completion_time_col
        if not col or col not in df.columns or not pd.api.types.is_numeric_dtype(df[col]):
            return None

        series = pd.to_numeric(df[col], errors='coerce').dropna()
        if len(series) < 5:
            return None

        median_time = float(series.median())
        mean_time = float(series.mean())
        std_time = float(series.std()) if float(series.std()) > 1e-5 else 1.0
        p05 = float(series.quantile(0.05))
        p25 = float(series.quantile(0.25))
        p75 = float(series.quantile(0.75))

        return {
            "median": median_time,
            "mean": mean_time,
            "std": std_time,
            "p05": p05,
            "p25": p25,
            "p75": p75,
            "min": float(series.min()),
            "max": float(series.max())
        }

    def evaluate_response_timing(
        self,
        row: Dict[str, Any],
        mapping: ColumnMapping,
        timing_stats: Optional[Dict[str, float]]
    ) -> Tuple[float, Optional[float], List[str]]:
        """
        Evaluates completion time risk for a single response.
        Returns:
            - time_risk_score: float (0 - 100)
            - duration_seconds: Optional[float]
            - timing_issues: List[str]
        """
        col = mapping.completion_time_col
        if not col or not timing_stats:
            return 0.0, None, []

        val = row.get(col)
        if val is None or pd.isna(val) or str(val).strip() == "":
            return 0.0, None, []

        try:
            seconds = float(val)
        except (ValueError, TypeError):
            return 40.0, None, [f"Invalid duration format in '{col}': {val}"]

        issues = []
        risk_score = 0.0
        median = timing_stats["median"]
        p05 = timing_stats["p05"]

        # Speeder check (extreme fast completion)
        if seconds < max(15.0, self.min_threshold_seconds * 0.3):
            # Extreme speeder (e.g. 8-15s)
            risk_score = min(100.0, 85.0 + max(0.0, (20.0 - seconds) * 1.0))
            issues.append(f"Extremely fast completion ({seconds:.0f}s vs median {median:.0f}s)")
        elif seconds < self.min_threshold_seconds or (seconds < p05 and seconds < median * 0.3):
            # Noticeable speed anomaly
            risk_score = 65.0
            issues.append(f"Fast completion anomaly ({seconds:.0f}s vs median {median:.0f}s)")
        elif seconds > 28800: # Over 8 hours
            risk_score = 25.0
            issues.append(f"Abnormally long idle duration ({seconds/3600:.1f} hours)")

        return round(risk_score, 1), seconds, issues
