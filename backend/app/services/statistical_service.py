"""
Statistical Analysis & Distribution Drift Service
Implements:
- Z-scores & IQR Fences
- Kolmogorov-Smirnov (KS) test for numerical distribution comparison
- Chi-Square Goodness-of-Fit test for categorical shift
- EWMA & Rolling Metrics for time-series drift
"""

import numpy as np
import pandas as pd
from scipy import stats
from typing import Dict, Any, List, Tuple

class StatisticalService:
    @staticmethod
    def calculate_z_scores(series: pd.Series) -> pd.Series:
        std = series.std()
        if std == 0 or np.isnan(std):
            return pd.Series(0, index=series.index)
        return (series - series.mean()) / std

    @staticmethod
    def calculate_iqr_outliers(series: pd.Series, multiplier: float = 1.5) -> pd.Series:
        q25, q75 = series.quantile(0.25), series.quantile(0.75)
        iqr = q75 - q25
        lower_bound = q25 - (multiplier * iqr)
        upper_bound = q75 + (multiplier * iqr)
        return (series < lower_bound) | (series > upper_bound)

    @staticmethod
    def kolmogorov_smirnov_test(sample1: np.ndarray, sample2: np.ndarray) -> Dict[str, Any]:
        """Compares numerical distributions (e.g. historical vs current wages or completion time)"""
        s1 = sample1[~np.isnan(sample1)]
        s2 = sample2[~np.isnan(sample2)]
        if len(s1) < 10 or len(s2) < 10:
            return {"statistic": 0.0, "p_value": 1.0, "drift_detected": False}
        
        stat, p_val = stats.ks_2samp(s1, s2)
        return {
            "ks_statistic": round(float(stat), 4),
            "p_value": round(float(p_val), 5),
            "drift_detected": bool(p_val < 0.05 and stat > 0.15)
        }

    @staticmethod
    def chi_square_category_test(observed_counts: Dict[str, int], expected_props: Dict[str, float]) -> Dict[str, Any]:
        """Compares categorical distributions (e.g. education or employment category frequencies)"""
        categories = list(expected_props.keys())
        obs = [observed_counts.get(c, 0) for c in categories]
        total_obs = sum(obs)
        if total_obs < 30:
            return {"chi2": 0.0, "p_value": 1.0, "drift_detected": False}

        exp = [expected_props[c] * total_obs for c in categories]
        
        # Adjust zeros in exp
        exp = [max(e, 0.001) for e in exp]

        try:
            stat, p_val = stats.chisquare(f_obs=obs, f_exp=exp)
            return {
                "chi2_statistic": round(float(stat), 4),
                "p_value": round(float(p_val), 5),
                "drift_detected": bool(p_val < 0.01)
            }
        except Exception:
            return {"chi2_statistic": 0.0, "p_value": 1.0, "drift_detected": False}

    @staticmethod
    def compute_temporal_ewma(series: pd.Series, span: int = 3) -> Tuple[pd.Series, pd.Series]:
        """Calculates Exponentially Weighted Moving Average and upper/lower 3-sigma bands"""
        ewma_mean = series.ewm(span=span, adjust=False).mean()
        ewma_std = series.ewm(span=span, adjust=False).std().fillna(series.std() if series.std() > 0 else 1.0)
        upper_band = ewma_mean + (2.5 * ewma_std)
        lower_band = ewma_mean - (2.5 * ewma_std)
        return ewma_mean, upper_band, lower_band

statistical_service = StatisticalService()
