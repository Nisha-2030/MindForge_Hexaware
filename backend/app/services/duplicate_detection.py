import hashlib
import numpy as np
import pandas as pd
from typing import Dict, List, Any, Tuple, Optional
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from app.models.schemas import ColumnMapping

class DuplicateDetectionService:
    def __init__(self, threshold: float = 0.85):
        self.threshold = threshold

    def detect_duplicates(self, df: pd.DataFrame, mapping: ColumnMapping) -> Dict[str, Tuple[float, Optional[str], str]]:
        """
        Detects exact and near duplicates across the survey dataset.
        Returns:
            Dict[resp_id, (similarity_score_pct, matched_resp_id, duplicate_type_description)]
        """
        id_col = mapping.response_id_col if mapping.response_id_col in df.columns else None
        n = len(df)
        results = {}

        if n <= 1:
            if n == 1:
                resp_id = str(df.iloc[0][id_col]) if id_col else "R0001"
                results[resp_id] = (0.0, None, "No other responses to compare")
            return results

        # Exclude ID column when checking for duplicates
        content_cols = [c for c in df.columns if c != id_col]
        
        # 1. Exact Row Hashing
        hashes = {}
        exact_duplicate_pairs = {}
        
        for idx, row in df.iterrows():
            resp_id = str(row[id_col]) if id_col else f"R{idx:04d}"
            # Construct deterministic string representation of row contents
            row_repr = "|".join([f"{col}:{str(row[col]).strip().lower()}" for col in content_cols])
            h = hashlib.sha256(row_repr.encode('utf-8')).hexdigest()
            
            if h in hashes:
                primary_id = hashes[h]
                exact_duplicate_pairs[resp_id] = (100.0, primary_id, f"Exact identical response to {primary_id}")
                # Also mark primary if not already marked
                if primary_id not in exact_duplicate_pairs:
                    exact_duplicate_pairs[primary_id] = (100.0, resp_id, f"Exact identical response to {resp_id}")
            else:
                hashes[h] = resp_id

        # 2. Near Duplicate Detection using TF-IDF & Matrix Representation
        # Build text documents for each row
        documents = []
        resp_ids = []
        for idx, row in df.iterrows():
            resp_id = str(row[id_col]) if id_col else f"R{idx:04d}"
            resp_ids.append(resp_id)
            tokens = []
            for col in content_cols:
                val = row[col]
                if pd.notna(val) and str(val).strip() != "":
                    tokens.append(f"{col}_{str(val).strip().lower()}")
            documents.append(" ".join(tokens))

        # Fit TF-IDF
        vectorizer = TfidfVectorizer(token_pattern=r"(?u)\b[\w\.-]+\b", min_df=1)
        tfidf_matrix = vectorizer.fit_transform(documents)

        # Compute pairwise Cosine Similarity matrix
        sim_matrix = cosine_similarity(tfidf_matrix)

        # Set diagonal to zero to ignore self-similarity
        np.fill_diagonal(sim_matrix, 0.0)

        for i, resp_id in enumerate(resp_ids):
            # If already an exact duplicate, keep exact match
            if resp_id in exact_duplicate_pairs:
                results[resp_id] = exact_duplicate_pairs[resp_id]
                continue

            max_sim_idx = int(np.argmax(sim_matrix[i]))
            max_sim_score = float(sim_matrix[i, max_sim_idx])
            sim_pct = round(max_sim_score * 100.0, 1)

            if max_sim_score >= self.threshold:
                matched_id = resp_ids[max_sim_idx]
                results[resp_id] = (
                    sim_pct,
                    matched_id,
                    f"Near-duplicate match with {matched_id} ({sim_pct}% cosine similarity)"
                )
            else:
                results[resp_id] = (
                    sim_pct,
                    resp_ids[max_sim_idx] if max_sim_score > 0.4 else None,
                    "Unique response" if sim_pct < 60.0 else f"Moderate similarity ({sim_pct}%)"
                )

        return results
