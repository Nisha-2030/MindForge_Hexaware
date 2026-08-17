import re
import pandas as pd
import numpy as np
from typing import Dict, List, Any, Tuple
from app.models.schemas import RuleSchema, RuleType, SeverityLevel, ValidationRangeConfig, ColumnMapping

class RuleEngine:
    def __init__(self, rules: List[RuleSchema] = None, range_config: ValidationRangeConfig = None):
        self.rules = rules or []
        self.range_config = range_config or ValidationRangeConfig()

    @staticmethod
    def get_default_rules(mapping: ColumnMapping, range_config: ValidationRangeConfig = None) -> List[RuleSchema]:
        cfg = range_config or ValidationRangeConfig()
        rules = []
        
        # Age validation rule
        if mapping.age_col:
            rules.append(RuleSchema(
                rule_id="default_rule_age_range",
                name="Age Valid Range Check",
                column=mapping.age_col,
                rule_type=RuleType.RANGE,
                condition=f"{cfg.min_age} - {cfg.max_age}",
                severity=SeverityLevel.ERROR,
                status=True,
                params={"min": cfg.min_age, "max": cfg.max_age}
            ))

        # Rating scale validation rules
        for col in mapping.rating_cols:
            col_lower = col.lower()
            is_nps = "nps" in col_lower or "10" in col_lower or "recommend" in col_lower
            min_r = 0.0 if is_nps else cfg.min_rating
            max_r = 10.0 if is_nps else cfg.max_rating
            
            rules.append(RuleSchema(
                rule_id=f"default_rule_rating_{col}",
                name=f"Rating Scale Check ({col})",
                column=col,
                rule_type=RuleType.RANGE,
                condition=f"{int(min_r)} - {int(max_r)}",
                severity=SeverityLevel.ERROR,
                status=True,
                params={"min": min_r, "max": max_r}
            ))

        # Completion time minimum rule
        if mapping.completion_time_col:
            rules.append(RuleSchema(
                rule_id="default_rule_min_completion_time",
                name="Minimum Completion Time Check",
                column=mapping.completion_time_col,
                rule_type=RuleType.RANGE,
                condition=f"Min {cfg.min_completion_time_sec}s",
                severity=SeverityLevel.WARNING,
                status=True,
                params={"min": cfg.min_completion_time_sec, "max": 86400}
            ))

        # Required response ID rule
        if mapping.response_id_col:
            rules.append(RuleSchema(
                rule_id="default_rule_req_id",
                name="Required Response ID",
                column=mapping.response_id_col,
                rule_type=RuleType.REQUIRED,
                condition="Cannot be empty",
                severity=SeverityLevel.ERROR,
                status=True,
                params={}
            ))

        return rules

    def evaluate_response(self, row: Dict[str, Any]) -> Tuple[List[str], float, bool]:
        """
        Evaluates a single survey response row against active rules.
        Returns:
            - violations: List of violation description strings
            - rule_score: float score from 0.0 to 100.0 representing rule risk
            - has_critical_error: bool flag indicating hard error
        """
        violations = []
        error_count = 0
        warning_count = 0

        for rule in self.rules:
            if not rule.status:
                continue

            col = rule.column
            val = row.get(col)
            violated = False
            message = ""

            # Check REQUIRED
            if rule.rule_type == RuleType.REQUIRED:
                if val is None or pd.isna(val) or str(val).strip() == "" or str(val).lower() == "nan":
                    violated = True
                    message = f"Missing required field: '{col}'"

            # Check RANGE
            elif rule.rule_type == RuleType.RANGE:
                if val is not None and not pd.isna(val) and str(val).strip() != "":
                    try:
                        num_val = float(val)
                        min_v = rule.params.get("min") if rule.params else None
                        max_v = rule.params.get("max") if rule.params else None
                        if min_v is not None and num_val < float(min_v):
                            violated = True
                            message = f"Field '{col}' value ({num_val}) below minimum limit ({min_v})"
                        elif max_v is not None and num_val > float(max_v):
                            violated = True
                            message = f"Field '{col}' value ({num_val}) above maximum limit ({max_v})"
                    except (ValueError, TypeError):
                        violated = True
                        message = f"Field '{col}' expected numeric range, received '{val}'"

            # Check DATA TYPE
            elif rule.rule_type == RuleType.DATA_TYPE:
                expected = (rule.params.get("type") if rule.params else "numeric").lower()
                if val is not None and not pd.isna(val):
                    if expected in ["numeric", "integer", "float", "number"]:
                        try:
                            float(val)
                        except (ValueError, TypeError):
                            violated = True
                            message = f"Field '{col}' has invalid data type (expected numeric)"

            # Check ALLOWED SET
            elif rule.rule_type == RuleType.ALLOWED_SET:
                allowed = rule.params.get("allowed", []) if rule.params else []
                if allowed and val is not None and not pd.isna(val) and str(val).strip() != "":
                    str_val = str(val).strip().lower()
                    allowed_lower = [str(a).strip().lower() for a in allowed]
                    if str_val not in allowed_lower:
                        violated = True
                        message = f"Field '{col}' value '{val}' not in allowed set: {allowed}"

            # Check FORMAT / REGEX
            elif rule.rule_type == RuleType.FORMAT:
                pattern = rule.params.get("pattern", "") if rule.params else ""
                if pattern and val is not None and not pd.isna(val):
                    if not re.search(pattern, str(val)):
                        violated = True
                        message = f"Field '{col}' failed format pattern match"

            if violated:
                violations.append(message)
                if rule.severity == SeverityLevel.ERROR:
                    error_count += 1
                else:
                    warning_count += 1

        # Calculate normalized rule risk score (0 - 100)
        # Error weights 40 points each, Warning weights 15 points each
        raw_score = (error_count * 45.0) + (warning_count * 20.0)
        rule_score = min(100.0, raw_score)
        has_critical_error = error_count >= 2 or (error_count >= 1 and rule_score >= 80.0)

        return violations, rule_score, has_critical_error
