# eSigma Phased Integration Roadmap & Architecture
**Intelligent Survey Data Validation Platform**
*Ministry of Statistics and Programme Implementation (MoSPI) / National Statistical Office (NSO)*

---

## 1. Context & Objective
The National Statistical Office (NSO) centralizes survey data updates via the **eSigma** platform using the CAPI mobile/tablet tool. Field Supervisors and Data Supervisors scrutinize and flag inconsistencies in the survey data.

This roadmap outlines the technical transition from a standalone analytical platform into a deeply integrated second validation layer within the eSigma and e-Sankhyiki ecosystems.

```mermaid
flowchart LR
    P1[Phase 1: Standalone Platform] --> P2[Phase 2: Secure API Gateway]
    P2 --> P3[Phase 3: Real-Time CAPI Sync]
    P3 --> P4[Phase 4: Feedback Loop]
    P4 --> P5[Phase 5: Native eSigma Engine]
```

---

## 2. Five-Phase Integration Blueprint

### Phase 1: Standalone Intelligent Validation Platform (Current Status)
- **Scope**: Standalone deployment operating on periodic batch exports (CSV, XLSX, JSON) from eSigma.
- **Capabilities**:
  - Independent database with historical baselines (2024-2025).
  - Unsupervised Machine Learning (Isolation Forest, LOF, DBSCAN).
  - Configurable deterministic integrity rules.
  - Standalone supervisory web dashboard with human-in-the-loop review queues.

### Phase 2: Secure Batch API Gateway Integration
- **Scope**: Establish automated scheduled API synchronization between eSigma central repository and the Validation Intelligence Engine.
- **Deliverables**:
  - Secure TLS 1.3 mutual authentication (mTLS) and OAuth2 service tokens.
  - Automated cron-triggered ingestion of newly completed FSU (First Stage Unit) schedules every night.
  - Immediate generation of preliminary anomaly dossiers before monthly bulletin extraction.

### Phase 3: Near Real-Time Intermediate Validation Layer
- **Scope**: Intermediate microservice validating survey batches as soon as Field Supervisors sync enumerator data.
- **Deliverables**:
  - Webhook triggers on CAPI schedule upload.
  - Sub-second preliminary rule and Isolation Forest scoring.
  - Automated alert dispatch to Field Supervisors when enumerator velocity or missingness exceeds tolerance.

### Phase 4: Bi-Directional Supervisor Feedback & Re-Training Loop
- **Scope**: Feeding supervisor adjudication decisions (`CONFIRM ANOMALY`, `MARK NORMAL`) back into the historical baseline engine.
- **Deliverables**:
  - Continuous refinement of regional IQR fences and normal bounds.
  - Adaptive tuning of Isolation Forest contamination rates based on verified false positive rates.
  - Audit trail synchronization between eSigma supervisory remarks and validation logs.

### Phase 5: Fully Native eSigma & e-Sankhyiki Integration
- **Scope**: Embedding the validation intelligence directly into the core eSigma platform and e-Sankhyiki portal.
- **Deliverables**:
  - In-app CAPI soft alerts informing enumerators of historical contextual anomalies during interview recording.
  - Unified national data quality dashboards for HSD leadership.
  - Automated pre-bulletin quality scorecards appended to official statistical releases.
