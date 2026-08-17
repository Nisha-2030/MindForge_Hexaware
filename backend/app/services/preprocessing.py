import os
import re
import pandas as pd
import numpy as np
from typing import Dict, List, Any, Tuple, Optional
from app.models.schemas import ColumnMapping

class PreprocessingService:
    @staticmethod
    def load_file(file_path: str) -> pd.DataFrame:
        """Loads a CSV or Excel file safely into a Pandas DataFrame."""
        if not os.path.exists(file_path):
            raise FileNotFoundError(f"Survey file not found at: {file_path}")
            
        ext = os.path.splitext(file_path)[1].lower()
        if ext == ".csv":
            # Try multiple encodings
            for enc in ["utf-8", "latin1", "iso-8859-1", "cp1252"]:
                try:
                    df = pd.read_csv(file_path, encoding=enc)
                    break
                except UnicodeDecodeError:
                    continue
            else:
                df = pd.read_csv(file_path, encoding="utf-8", errors="replace")
        elif ext in [".xlsx", ".xls"]:
            df = pd.read_excel(file_path)
        else:
            raise ValueError(f"Unsupported file format: {ext}. Expected .csv or .xlsx")

        # Clean column headers
        df.columns = [str(c).strip() for c in df.columns]
        return df

    @staticmethod
    def infer_column_semantics(df: pd.DataFrame) -> ColumnMapping:
        """Heuristically infers survey column mappings."""
        mapping = ColumnMapping()
        cols = list(df.columns)
        lower_cols = {c: c.lower() for c in cols}

        # Response ID detection
        for c, lc in lower_cols.items():
            if lc in ["response_id", "responseid", "id", "respondent_id", "respid", "submission_id"]:
                mapping.response_id_col = c
                break
        if not mapping.response_id_col:
            # Look for columns starting with ID
            for c, lc in lower_cols.items():
                if "id" in lc:
                    mapping.response_id_col = c
                    break

        # Age column detection
        for c, lc in lower_cols.items():
            if lc in ["age", "respondent_age", "user_age", "years_old"] or "age" in lc:
                mapping.age_col = c
                break

        # Completion time / duration detection
        for c, lc in lower_cols.items():
            if any(k in lc for k in ["completion_time", "duration", "time_taken", "seconds", "elapsed", "survey_time"]):
                mapping.completion_time_col = c
                break

        # Rating columns detection (Likert scale 1-5, 1-7, 1-10 or prefixed with q, rating, score)
        rating_cols = []
        text_cols = []
        categorical_cols = []
        numerical_cols = []

        for c in cols:
            if c in [mapping.response_id_col, mapping.age_col, mapping.completion_time_col]:
                continue
            
            lc = lower_cols[c]
            series = df[c]
            
            # Text comments detection
            if series.dtype == object:
                sample_texts = series.dropna().astype(str).tolist()
                avg_length = np.mean([len(t.split()) for t in sample_texts]) if sample_texts else 0
                if any(k in lc for k in ["comment", "feedback", "text", "reason", "opinion", "why", "describe"]) or avg_length > 4:
                    text_cols.append(c)
                else:
                    unique_vals = series.nunique()
                    if unique_vals < 25:
                        categorical_cols.append(c)
                    else:
                        text_cols.append(c)
            elif pd.api.types.is_numeric_dtype(series):
                non_null = series.dropna()
                if len(non_null) > 0:
                    min_v, max_v = non_null.min(), non_null.max()
                    # Rating questions usually range 1-5, 1-7, 1-10 with integer values
                    if (min_v >= 0 and max_v <= 10 and series.nunique() <= 11) or re.match(r"^q\d+", lc) or "rating" in lc or "score" in lc or "satisfaction" in lc:
                        rating_cols.append(c)
                    else:
                        numerical_cols.append(c)
                else:
                    numerical_cols.append(c)

        mapping.rating_cols = rating_cols
        mapping.text_cols = text_cols
        mapping.categorical_cols = categorical_cols
        mapping.numerical_cols = numerical_cols

        return mapping

    @staticmethod
    def get_dataset_metadata(df: pd.DataFrame) -> Dict[str, Any]:
        """Calculates dataset preview and column inspection metrics."""
        preview_rows = df.head(10).replace({np.nan: None}).to_dict(orient="records")
        detected_types = {}
        missing_counts = {}

        for col in df.columns:
            missing_counts[col] = int(df[col].isna().sum())
            if pd.api.types.is_numeric_dtype(df[col]):
                if pd.api.types.is_integer_dtype(df[col]):
                    detected_types[col] = "Integer"
                else:
                    detected_types[col] = "Float"
            elif pd.api.types.is_datetime64_any_dtype(df[col]):
                detected_types[col] = "Datetime"
            elif pd.api.types.is_bool_dtype(df[col]):
                detected_types[col] = "Boolean"
            else:
                detected_types[col] = "Text / Categorical"

        return {
            "row_count": len(df),
            "column_count": len(df.columns),
            "columns": list(df.columns),
            "detected_types": detected_types,
            "missing_counts": missing_counts,
            "preview_rows": preview_rows
        }
