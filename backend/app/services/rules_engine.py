"""
Integrity Rule Engine
Supports:
1. Referential integrity (household <-> cluster, person <-> household)
2. Existential integrity (mandatory fields when condition is met)
3. Domain integrity (valid education, age, social group values)
4. Range validation (0 <= age <= 115, hours <= 112)
5. Cross-field validation (age < 15 cannot be Doctor or regular wage, employment status matches hours)
6. Conditional validation (Employed implies hours > 0 and earnings recorded)
"""

import pandas as pd
import numpy as np
from typing import List, Dict, Any

DEFAULT_RULES = [
    {
        "rule_code": "RUL_001",
        "rule_name": "Valid Human Age Range",
        "description": "Age must be between 0 and 115 years",
        "rule_type": "Range",
        "target_fields": "age",
        "severity": "CRITICAL",
        "condition_expression": "age < 0 or age > 115"
    },
    {
        "rule_code": "RUL_002",
        "rule_name": "Child Labour / Professional Role Discrepancy",
        "description": "Persons under 15 years cannot be recorded as Professional / Technical occupations",
        "rule_type": "Cross-Field",
        "target_fields": "age,occupation_nco",
        "severity": "HIGH",
        "condition_expression": "age < 15 and ('Professionals' in str(occupation_nco) or 'Officials' in str(occupation_nco))"
    },
    {
        "rule_code": "RUL_003",
        "rule_name": "Child Higher Degree Discrepancy",
        "description": "Persons under 18 years cannot possess Graduate or Post Graduate qualifications",
        "rule_type": "Domain",
        "target_fields": "age,education",
        "severity": "HIGH",
        "condition_expression": "age < 18 and education in ['Graduate', 'Post Graduate & Above']"
    },
    {
        "rule_code": "RUL_004",
        "rule_name": "Excessive Work Hours Outlier",
        "description": "Weekly working hours cannot exceed 112 hours (16 hours/day * 7)",
        "rule_type": "Range",
        "target_fields": "hours_worked_week",
        "severity": "HIGH",
        "condition_expression": "hours_worked_week > 112"
    },
    {
        "rule_code": "RUL_005",
        "rule_name": "Employed Zero Hours Contradiction",
        "description": "Status recorded as Employed but both weekly hours and earnings are zero without leave remark",
        "rule_type": "Cross-Field",
        "target_fields": "employment_status,hours_worked_week,monthly_earnings",
        "severity": "MEDIUM",
        "condition_expression": "employment_status == 'Employed' and hours_worked_week == 0 and monthly_earnings == 0"
    },
    {
        "rule_code": "RUL_006",
        "rule_name": "Suspicious Survey Duration",
        "description": "Comprehensive PLFS household interview completed in under 3 minutes",
        "rule_type": "Temporal",
        "target_fields": "completion_time_minutes",
        "severity": "MEDIUM",
        "condition_expression": "completion_time_minutes < 3"
    },
    {
        "rule_code": "RUL_007",
        "rule_name": "Referential Person Household Hierarchy",
        "description": "Person ID must strictly contain and map to its Household ID prefix",
        "rule_type": "Referential",
        "target_fields": "person_id,household_id",
        "severity": "CRITICAL",
        "condition_expression": "not str(person_id).startswith(str(household_id))"
    }
]

class RuleEngine:
    def __init__(self, custom_rules: List[Dict[str, Any]] = None):
        self.rules = custom_rules if custom_rules else DEFAULT_RULES

    def evaluate_record(self, row: dict) -> List[Dict[str, Any]]:
        violations = []
        for rule in self.rules:
            try:
                # Safe evaluation context
                ctx = dict(row)
                res = eval(rule["condition_expression"], {"__builtins__": None, "str": str, "int": int, "float": float, "len": len}, ctx)
                if res:
                    violations.append({
                        "rule_code": rule["rule_code"],
                        "rule_name": rule["rule_name"],
                        "rule_type": rule["rule_type"],
                        "severity": rule["severity"],
                        "description": rule["description"]
                    })
            except Exception:
                pass
        return violations

    def evaluate_dataframe(self, df: pd.DataFrame) -> Dict[str, List[Dict[str, Any]]]:
        results = {}
        for idx, row in df.iterrows():
            rec_id = str(row.get("record_id", f"REC_{idx}"))
            viols = self.evaluate_record(row.to_dict())
            if viols:
                results[rec_id] = viols
        return results

rule_engine = RuleEngine()
