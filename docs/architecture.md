# System Architecture & Technical Specifications
**Intelligent Survey Data Validation Platform**
*Ministry of Statistics and Programme Implementation (MoSPI) / National Statistical Office (NSO)*

---

## 1. Executive Summary
The Intelligent Survey Data Validation Platform functions as an AI-powered **Second Validation Layer** designed to augment existing CAPI (Computer Assisted Personal Interviewing) data collection instruments in the Periodic Labour Force Survey (PLFS) and multi-survey official statistics operations.

Traditional CAPI hard/soft checks operate as isolated deterministic gates validating field data types, mandatory null constraints, and single-record ranges. The Intelligent Validation Layer extends scrutiny to multivariate historical baselines, interviewer velocity biases, cluster demographic shifts, and regional aggregate discrepancies.

```mermaid
flowchart TD
    subgraph Layer1 [1. Ingestion & Preprocessing]
        A[CAPI Schedules / CSV / XLSX / JSON] --> B[Schema Standardization & Type Validation]
    end

    subgraph Layer2 [2. Multi-Engine Scrutiny]
        B --> C[Integrity Rule Engine: Domain & Cross-Field]
        B --> D[Historical Baseline Engine: 2024-2025 Norms]
        B --> E[Statistical Anomaly Engine: KS, Chi-Sq, Z-Scores]
        B --> F[Unsupervised ML Engine: Isolation Forest & LOF]
        B --> G[Text Duplicate Engine: TF-IDF & Cosine]
    end

    subgraph Layer3 [3. Hierarchical Aggregation]
        C & D & E & F & G --> H[Record Scrutiny]
        C & D & E & F & G --> I[Enumerator Peer Comparison]
        C & D & E & F & G --> J[Cluster / FSU Spatial Shift]
        C & D & E & F & G --> K[Aggregate & Temporal Trajectory]
    end

    subgraph Layer4 [4. Synthesis & Explainability]
        H & I & J & K --> L[Probabilistic Risk Engine: 0-100 Score]
        L --> M[Explainable AI Engine: Multi-Factor Breakdown]
        M --> N[Local LLM / Deterministic Evidence Generator]
    end

    subgraph Layer5 [5. Dissemination & Review]
        N --> O[Executive MoSPI Dashboard]
        O --> P[Human Supervisor Adjudication Queue]
        O --> Q[PDF / CSV / JSON Audit Reports]
        O --> R[eSigma Phased Integration Gateway]
    end
```

---

## 2. Component Architecture

### 2.1 Backend Services (`backend/app/services/`)
- **`ingestion_service.py`**: Orchestrates batch file ingestion, initiates asynchronous validation jobs, and commits audit logs.
- **`rules_engine.py`**: High-performance Python expression evaluator for deterministic referential, existential, domain, range, and cross-field logic.
- **`baseline_service.py`**: Multi-tiered statistical norm aggregator querying historical records across National, State, District, Cluster, and Enumerator dimensions.
- **`statistical_service.py`**: Computes Z-scores, Interquartile Range (IQR) fences, two-sample Kolmogorov-Smirnov distribution tests, Chi-square category tests, and EWMA time-series smoothers.
- **`ml_anomaly_service.py`**: Fits unsupervised Scikit-learn models (`IsolationForest`, `LocalOutlierFactor`, `DBSCAN`, `PCA`, `TF-IDF + Cosine Similarity`).
- **`hierarchical_service.py`**: Calculates interviewer peer deviation z-scores and cluster demographic shifts.
- **`risk_scoring_service.py`**: Multi-signal composite weighted engine producing a 0-100 risk score and 0-100 trust score.
- **`explainability_service.py`**: Generates evidence breakdowns and connects to local Ollama (Llama 3.1) or fallback deterministic templating.
- **`report_service.py`**: Generates printable HTML/PDF, CSV, and JSON audit dossiers.

### 2.2 Frontend Services (`frontend/src/`)
- **React 18 + Vite SPA**: Modular, responsive single-page web application.
- **Tailwind CSS Design System**: Government of India MoSPI blue/navy theme, accessible cards, custom data tables, and modal dialogs.
- **Recharts**: Interactive SVG charts (Donut severity charts, Layer breakdown bars, Time-series lines, Spatial bubble maps).
- **Role-Based Access Control (RBAC)**: Switchable roles (Administrator, HSD Official, Data Supervisor, Field Supervisor, Statistical Analyst).

---

## 3. Security & Confidentiality Framework
- **Strict On-Premise Execution**: No survey schedule records, free-text remarks, or identifiers are transmitted to third-party cloud APIs.
- **Privacy Preservation in Spatial Maps**: No exact household GPS coordinates or personal addresses are visualized; geospatial bubbles aggregate strictly to the district centroid level.
- **Non-Destructive Scrutiny**: Flagged records are never deleted; status transitions (Review, Confirmed, Normal) are tracked in append-only audit tables.
