import numpy as np
import pandas as pd
from typing import Dict, List, Any, Tuple
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
from app.models.schemas import ColumnMapping

class AnomalyDetectionService:
    def __init__(self, contamination: float = 0.05):
        self.contamination = contamination
        self.model = IsolationForest(
            n_estimators=120,
            contamination=contamination,
            random_state=42,
            n_jobs=-1
        )
        self.scaler = StandardScaler()
        self.feature_names = []

    def fit_predict_dataset(self, df: pd.DataFrame, mapping: ColumnMapping) -> Dict[str, Tuple[float, str]]:
        """
        Trains Isolation Forest on survey responses and calculates normalized anomaly scores (0 - 100).
        Returns a dict mapping: response_id -> (anomaly_score, anomaly_reason)
        """
        id_col = mapping.response_id_col if mapping.response_id_col in df.columns else None
        
        # Assemble feature columns: numerical + ratings + age + completion_time + one-hot encoded categoricals
        feature_df = pd.DataFrame(index=df.index)
        
        num_candidates = mapping.numerical_cols + mapping.rating_cols
        if mapping.age_col and mapping.age_col in df.columns:
            num_candidates.append(mapping.age_col)
        if mapping.completion_time_col and mapping.completion_time_col in df.columns:
            num_candidates.append(mapping.completion_time_col)

        # Handle numeric features with median imputation
        for col in num_candidates:
            if col in df.columns:
                series = pd.to_numeric(df[col], errors='coerce')
                median_val = series.median() if not pd.isna(series.median()) else 0.0
                feature_df[col] = series.fillna(median_val)

        # Handle categorical features with one-hot encoding
        for col in mapping.categorical_cols:
            if col in df.columns:
                dummies = pd.get_dummies(df[col].astype(str).fillna("Unknown"), prefix=col, drop_first=True)
                feature_df = pd.concat([feature_df, dummies], axis=1)

        if feature_df.empty or len(feature_df.columns) == 0:
            # Fallback if no numeric or categorical features found
            results = {}
            for idx, row in df.iterrows():
                resp_id = str(row[id_col]) if id_col else f"R{idx:04d}"
                results[resp_id] = (0.0, "Insufficient features for ML anomaly modeling")
            return results

        self.feature_names = list(feature_df.columns)
        
        # Handle small dataset edge case
        if len(feature_df) < 5:
            results = {}
            for idx, row in df.iterrows():
                resp_id = str(row[id_col]) if id_col else f"R{idx:04d}"
                results[resp_id] = (10.0, "Dataset too small for reliable isolation forest baseline")
            return results

        # Scale features
        X = self.scaler.fit_transform(feature_df.values)
        
        # Fit Isolation Forest
        self.model.fit(X)
        
        # Raw decision function: lower values represent greater anomalies
        raw_scores = self.model.decision_function(X) # typically roughly [-0.5, 0.5]
        
        # Normalize to 0 - 100 risk score
        # Lower raw score => Higher anomaly risk score
        min_score = raw_scores.min()
        max_score = raw_scores.max()
        range_span = (max_score - min_score) if (max_score - min_score) > 1e-5 else 1.0
        
        # Invert so worst anomaly gets 100, standard response gets ~ 5-20
        normalized_scores = 100.0 * (1.0 - ((raw_scores - min_score) / range_span))
        
        # Predictions: -1 indicates anomaly, 1 indicates normal
        preds = self.model.predict(X)

        results = {}
        for i, (idx, row) in enumerate(df.iterrows()):
            resp_id = str(row[id_col]) if id_col else f"R{idx:04d}"
            norm_score = float(np.clip(normalized_scores[i], 0.0, 100.0))
            is_anomaly_flag = preds[i] == -1

            if is_anomaly_flag or norm_score > 65.0:
                # Find the feature with highest deviation from mean
                deviations = np.abs(X[i])
                top_feature_idx = int(np.argmax(deviations))
                top_feature = self.feature_names[top_feature_idx]
                reason = f"High dimensional divergence in feature '{top_feature}' (Isolation Forest score {norm_score:.1f})"
            else:
                reason = "Conforms to multivariate distribution baseline"

            results[resp_id] = (round(norm_score, 1), reason)

        return results
