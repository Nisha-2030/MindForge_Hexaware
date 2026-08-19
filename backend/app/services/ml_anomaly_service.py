"""
Machine Learning Anomaly Detection Service
Implements:
1. Isolation Forest (Primary unsupervised outlier detector)
2. Local Outlier Factor (LOF - local density estimator)
3. DBSCAN (Unusual density clusters)
4. PCA (2D dimensionality reduction for visual inspection)
5. TF-IDF + Cosine Similarity (Text duplicate and pattern copy detection)
"""

import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.neighbors import LocalOutlierFactor
from sklearn.cluster import DBSCAN
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from typing import Dict, Any, List, Tuple

class MLAnomalyService:
    def __init__(self):
        self.feature_columns = [
            "age",
            "household_size",
            "hours_worked_week",
            "monthly_earnings",
            "completion_time_minutes"
        ]
        self.scaler = StandardScaler()
        self.iso_forest = IsolationForest(
            n_estimators=120,
            contamination=0.04,
            random_state=42,
            n_jobs=-1
        )
        self.lof = LocalOutlierFactor(
            n_neighbors=25,
            contamination=0.03,
            novelty=False
        )
        self.pca = PCA(n_components=2, random_state=42)

    def _prepare_numerical_matrix(self, df: pd.DataFrame) -> Tuple[np.ndarray, List[str]]:
        # Fill missing values and encode employment flag
        df_clean = df.copy()
        for col in self.feature_columns:
            if col not in df_clean.columns:
                df_clean[col] = 0
            df_clean[col] = pd.to_numeric(df_clean[col], errors="coerce").fillna(0)

        # Derived indicators: earnings per hour, completion velocity
        hours = np.maximum(df_clean["hours_worked_week"].values, 1.0)
        df_clean["hourly_rate"] = df_clean["monthly_earnings"].values / (hours * 4.33)
        df_clean["time_per_question"] = df_clean["completion_time_minutes"].values / 28.0

        feat_cols = self.feature_columns + ["hourly_rate", "time_per_question"]
        X = df_clean[feat_cols].values
        X_scaled = self.scaler.fit_transform(X)
        return X_scaled, feat_cols

    def run_isolation_forest(self, df: pd.DataFrame) -> np.ndarray:
        """Returns anomaly score normalized between 0.0 (normal) and 1.0 (highly anomalous)"""
        if len(df) < 15:
            return np.zeros(len(df))

        X_scaled, _ = self._prepare_numerical_matrix(df)
        self.iso_forest.fit(X_scaled)
        
        # decision_function returns negative for outliers, positive for inliers
        raw_scores = self.iso_forest.decision_function(X_scaled)
        
        # Invert and normalize to [0, 1] range: lower raw score = higher anomaly score
        min_s, max_s = raw_scores.min(), raw_scores.max()
        if max_s == min_s:
            norm_scores = np.zeros(len(df))
        else:
            norm_scores = 1.0 - ((raw_scores - min_s) / (max_s - min_s))
        return norm_scores

    def run_local_outlier_factor(self, df: pd.DataFrame) -> np.ndarray:
        """Returns LOF anomaly score scaled to [0, 1]"""
        if len(df) < 30:
            return np.zeros(len(df))

        X_scaled, _ = self._prepare_numerical_matrix(df)
        labels = self.lof.fit_predict(X_scaled)
        negative_factor = self.lof.negative_outlier_factor_
        
        # LOF values < -1.5 are strong local anomalies
        lof_scores = np.clip((-negative_factor - 1.0) / 2.0, 0.0, 1.0)
        return lof_scores

    def run_dbscan_clustering(self, df: pd.DataFrame) -> np.ndarray:
        """Labels noise/atypical records as -1, normal clusters as >= 0"""
        if len(df) < 30:
            return np.zeros(len(df), dtype=int)

        X_scaled, _ = self._prepare_numerical_matrix(df)
        db = DBSCAN(eps=1.8, min_samples=8)
        cluster_labels = db.fit_predict(X_scaled)
        return cluster_labels

    def compute_pca_coordinates(self, df: pd.DataFrame) -> List[Dict[str, float]]:
        """Projects multi-dimensional survey data into 2D for interactive visualization"""
        if len(df) < 5:
            return [{"pca_x": 0.0, "pca_y": 0.0} for _ in range(len(df))]

        X_scaled, _ = self._prepare_numerical_matrix(df)
        coords = self.pca.fit_transform(X_scaled)
        return [{"pca_x": round(float(c[0]), 3), "pca_y": round(float(c[1]), 3)} for c in coords]

    def detect_duplicate_remarks(self, df: pd.DataFrame, threshold: float = 0.85) -> List[Dict[str, Any]]:
        """Identifies suspicious near-duplicate free-text remarks using TF-IDF and Cosine Similarity"""
        remarks = df["remarks"].fillna("").astype(str).tolist()
        valid_indices = [i for i, r in enumerate(remarks) if len(r.strip()) > 10]
        if len(valid_indices) < 2:
            return []

        sample_texts = [remarks[i] for i in valid_indices]
        try:
            vec = TfidfVectorizer(ngram_range=(1, 2), stop_words="english", max_features=500)
            tfidf_mat = vec.fit_transform(sample_texts)
            sim_matrix = cosine_similarity(tfidf_mat)
            
            duplicates = []
            n = len(valid_indices)
            for i in range(n):
                for j in range(i + 1, n):
                    score = sim_matrix[i, j]
                    if score >= threshold:
                        orig_i = valid_indices[i]
                        orig_j = valid_indices[j]
                        duplicates.append({
                            "record_id_1": str(df.iloc[orig_i].get("record_id")),
                            "record_id_2": str(df.iloc[orig_j].get("record_id")),
                            "enumerator_1": str(df.iloc[orig_i].get("enumerator_id")),
                            "enumerator_2": str(df.iloc[orig_j].get("enumerator_id")),
                            "similarity_score": round(float(score), 3),
                            "sample_text": remarks[orig_i]
                        })
            return duplicates
        except Exception:
            return []

ml_anomaly_service = MLAnomalyService()
