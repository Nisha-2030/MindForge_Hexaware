import numpy as np
import pandas as pd
from typing import Dict, List, Any, Tuple
from collections import Counter
from app.models.schemas import ColumnMapping

class PatternDetectionService:
    def __init__(self, straight_line_threshold: float = 0.80):
        self.straight_line_threshold = straight_line_threshold

    def evaluate_response_pattern(self, row: Dict[str, Any], mapping: ColumnMapping) -> Tuple[float, float, List[str]]:
        """
        Evaluates straight-line and repetitive answer patterns across survey question/rating columns.
        Returns:
            - straight_line_ratio: float (0 - 100)
            - pattern_risk_score: float (0 - 100)
            - detected_patterns: List of descriptions
        """
        target_cols = mapping.rating_cols if mapping.rating_cols else mapping.numerical_cols
        if not target_cols or len(target_cols) < 3:
            return 0.0, 0.0, []

        answers = []
        for col in target_cols:
            val = row.get(col)
            if val is not None and not pd.isna(val) and str(val).strip() != "":
                try:
                    answers.append(float(val))
                except (ValueError, TypeError):
                    answers.append(str(val).strip())

        if len(answers) < 3:
            return 0.0, 0.0, []

        counts = Counter(answers)
        most_common_val, most_common_count = counts.most_common(1)[0]
        straight_line_ratio = (most_common_count / len(answers)) * 100.0

        patterns_found = []
        pattern_risk = 0.0

        # Check straight line threshold
        if straight_line_ratio >= (self.straight_line_threshold * 100.0):
            patterns_found.append(
                f"Straight-line pattern: {straight_line_ratio:.0f}% of responses are identical ({most_common_val})"
            )
            # High penalty for pure straight line (e.g. 100% gives 95-100 score)
            pattern_risk = min(100.0, 60.0 + (straight_line_ratio - 80.0) * 2.0)

        # Check alternating pattern (e.g., 1, 2, 1, 2, 1, 2)
        if len(answers) >= 6 and len(set(answers)) == 2:
            if all(answers[i] == answers[i % 2] for i in range(len(answers))):
                patterns_found.append("Alternating repetitive pattern (e.g. A-B-A-B)")
                pattern_risk = max(pattern_risk, 85.0)

        # Zero variance on numeric ratings
        numeric_answers = [a for a in answers if isinstance(a, (int, float))]
        if len(numeric_answers) >= 4 and np.std(numeric_answers) == 0.0:
            if "Straight-line pattern" not in " ".join(patterns_found):
                patterns_found.append("Zero variance across all rating fields")
            pattern_risk = max(pattern_risk, 90.0)

        return round(straight_line_ratio, 1), round(pattern_risk, 1), patterns_found
