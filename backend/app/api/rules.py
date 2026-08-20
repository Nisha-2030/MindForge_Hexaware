import uuid
from typing import List, Dict, Any
from fastapi import APIRouter, HTTPException
from app.database import db_manager
from app.models.schemas import RuleSchema, RuleCreate, RuleUpdate

router = APIRouter()

@router.get("/rules", response_model=List[Dict[str, Any]])
async def get_all_rules():
    """Fetches all configured data quality rules."""
    rules = list(db_manager.rules.find())
    for r in rules:
        if "_id" in r:
            r["_id"] = str(r["_id"])
    return rules

@router.post("/rules", response_model=Dict[str, Any])
async def create_rule(rule_in: RuleCreate):
    """Creates a new data quality validation rule."""
    rule_id = f"rule_{uuid.uuid4().hex[:8]}"
    rule_doc = {
        "rule_id": rule_id,
        "name": rule_in.name,
        "column": rule_in.column,
        "rule_type": rule_in.rule_type.value,
        "condition": rule_in.condition,
        "severity": rule_in.severity.value,
        "status": rule_in.status,
        "params": rule_in.params or {}
    }
    db_manager.rules.insert_one(rule_doc)
    if "_id" in rule_doc:
        rule_doc["_id"] = str(rule_doc["_id"])
    return rule_doc

@router.put("/rules/{rule_id}", response_model=Dict[str, Any])
async def update_rule(rule_id: str, rule_update: RuleUpdate):
    """Updates an existing data quality validation rule."""
    existing = db_manager.rules.find_one({"rule_id": rule_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Rule not found")

    update_fields = {}
    if rule_update.name is not None:
        update_fields["name"] = rule_update.name
    if rule_update.column is not None:
        update_fields["column"] = rule_update.column
    if rule_update.rule_type is not None:
        update_fields["rule_type"] = rule_update.rule_type.value
    if rule_update.condition is not None:
        update_fields["condition"] = rule_update.condition
    if rule_update.severity is not None:
        update_fields["severity"] = rule_update.severity.value
    if rule_update.status is not None:
        update_fields["status"] = rule_update.status
    if rule_update.params is not None:
        update_fields["params"] = rule_update.params

    if update_fields:
        db_manager.rules.update_one({"rule_id": rule_id}, {"$set": update_fields})

    updated = db_manager.rules.find_one({"rule_id": rule_id})
    if "_id" in updated:
        updated["_id"] = str(updated["_id"])
    return updated

@router.delete("/rules/{rule_id}")
async def delete_rule(rule_id: str):
    """Deletes a validation rule."""
    existing = db_manager.rules.find_one({"rule_id": rule_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Rule not found")

    db_manager.rules.delete_one({"rule_id": rule_id})
    return {"status": "success", "message": f"Rule '{rule_id}' deleted successfully."}
