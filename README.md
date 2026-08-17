# SurveyTrust AI

> **Intelligent Survey Data Validation & Trust Scoring Platform**

SurveyTrust AI is a production-style, AI-powered survey data validation platform engineered to analyze survey datasets (CSV & XLSX), identify potentially unreliable responses across 8 multi-stage signal dimensions, compute transparent probabilistic trust & risk scores (0–100), and provide explainable AI insights powered by Gemini 2.5 Flash with deterministic fallback.

---

## Central Product Philosophy

> *"AI does not simply declare whether data is definitively real or fake. Instead, it evaluates multiple orthogonal signals to determine how trustworthy each survey response appears, explains the transparent evidence, and empowers human auditors to make informed final decisions."*

Responses are classified into four actionable tiers:
- **`TRUSTED`** (Risk 0–30%): Clean, consistent, and statistically sound responses.
- **`NEEDS REVIEW`** (Risk 31–70%): Submissions exhibiting moderate signal anomalies requiring triage.
- **`SUSPICIOUS`** (Risk 71–100%): Extreme multi-dimensional divergence, straight-line answers, or bot-speed submissions.
- **`INVALID`**: Critical deterministic schema or boundary violations.

---

## System Architecture

```
                                  SurveyTrust AI Architecture
                                  
   +-----------------------------------------------------------------------------------------+
   |                                React 18 + Vite Frontend                                 |
   |   [Overview] [Upload Wizard] [Response Grid] [Flagged Queue] [AI Insights] [Rules] ...  |
   +--------------------------------------------+--------------------------------------------+
                                                | Axios REST API
                                                v
   +-----------------------------------------------------------------------------------------+
   |                                  FastAPI Backend Core                                   |
   |                     Configurable Routes, CORS, PyMongo / In-Memory Store                |
   +--------------------------------------------+--------------------------------------------+
                                                |
        +---------------------------------------+---------------------------------------+
        |                                                                               |
        v                                                                               v
   +-----------------------------------------+                     +-----------------------------------+
   |       Multi-Stage ML & Rule Pipeline    |                     |      Explainable AI (LLM)         |
   |                                         |                     |                                   |
   |  1. Preprocessing & Type Inference      |                     |  1. Gemini 2.5 Flash              |
   |  2. Configurable Deterministic Rules    |                     |  2. Structured Evidence Prompts   |
   |  3. Statistical IQR & Z-score Bounds    |                     |  3. Robust Fallback Templates     |
   |  4. Scikit-learn Isolation Forest       |                     |  (No raw scoring in LLM)          |
   |  5. TF-IDF + Cosine Duplicate Engine    |                     +-----------------------------------+
   |  6. Straight-Line Variance Detector     |
   |  7. Completion-Time Anomaly Engine      |
   |  8. Transparent Risk / Trust Fusion     |
   +-----------------------------------------+
```

---

## Key Features

1. **Multi-Stage Validation Pipeline**: Combines deterministic rules, IQR/Z-score statistics, Scikit-learn Isolation Forest ML, TF-IDF cosine duplicate matching, straight-line pattern analysis, and duration speed checks.
2. **Transparent Scoring Formula**: Composite risk score calculated as a weighted sum of normalized signals:
   $$\text{Risk Score} = 0.20 \times \text{Rule} + 0.25 \times \text{ML Anomaly} + 0.20 \times \text{Duplicate} + 0.15 \times \text{Pattern} + 0.20 \times \text{Time}$$
   $$\text{Trust Score} = 100 - \text{Risk Score}$$
3. **Turnkey Demo Dataset**: Pre-seeded with 1,050 realistic responses containing engineered duplicates, speeders, straight-liners, and outliers with an instant 1-click `[ Load Demo Survey ]` action.
4. **Explainable AI (XAI)**: Gemini 2.5 Flash explains *why* a response was flagged based strictly on extracted quantitative evidence, coupled with a deterministic template fallback if `GEMINI_API_KEY` is not provided.
5. **Human-in-the-Loop (HITL)**: Full audit decision tracking (`Mark Trusted`, `Mark Invalid`, `Keep for Review`) with reviewer notes and state persistence.
6. **Dual-Mode Data Storage**: Connects automatically to MongoDB (`mongodb://localhost:27017`) when available, and seamlessly activates an embedded in-memory JSON document store if MongoDB is offline.
7. **Quality Rules Console**: Dynamically create and customize range, required, categorical, and format rules.

---

## Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Recharts, Lucide Icons, Axios, React Router v6
- **Backend**: Python 3.11+, FastAPI, Pydantic v2, Uvicorn
- **Machine Learning & Data**: Scikit-learn (Isolation Forest), Pandas, NumPy, OpenPyXL
- **Text & Duplicate Processing**: Scikit-learn TF-IDF Vectorizer + Cosine Similarity, SHA-256 Hashing
- **LLM**: Google Generative AI (Gemini 2.5 Flash via `google-genai` / `google.generativeai`)
- **Database**: PyMongo with automatic In-Memory JSON datastore fallback
- **Containerization**: Docker & Docker Compose

---

## Project Structure

```
surveytrust-ai/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AnalysisLoaderModal.jsx
│   │   │   ├── CreateRuleModal.jsx
│   │   │   ├── EvidenceBar.jsx
│   │   │   ├── KpiCard.jsx
│   │   │   ├── ReviewModal.jsx
│   │   │   ├── StatusBadge.jsx
│   │   │   └── TrustGauge.jsx
│   │   ├── context/
│   │   │   └── SurveyContext.jsx
│   │   ├── layouts/
│   │   │   └── DashboardLayout.jsx
│   │   ├── pages/
│   │   │   ├── AiInsightsPage.jsx
│   │   │   ├── AnalyticsPage.jsx
│   │   │   ├── FlaggedResponsesPage.jsx
│   │   │   ├── OverviewPage.jsx
│   │   │   ├── ResponseAnalysisPage.jsx
│   │   │   ├── ResponseDetailsPage.jsx
│   │   │   ├── RulesPage.jsx
│   │   │   ├── SettingsPage.jsx
│   │   │   └── UploadPage.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── Dockerfile
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── analytics.py
│   │   │   ├── demo.py
│   │   │   ├── insights.py
│   │   │   ├── responses.py
│   │   │   ├── reviews.py
│   │   │   ├── rules.py
│   │   │   ├── settings.py
│   │   │   ├── surveys.py
│   │   │   └── upload.py
│   │   ├── services/
│   │   │   ├── anomaly_detection.py
│   │   │   ├── completion_time_analysis.py
│   │   │   ├── duplicate_detection.py
│   │   │   ├── llm_service.py
│   │   │   ├── pattern_detection.py
│   │   │   ├── preprocessing.py
│   │   │   ├── report_service.py
│   │   │   ├── risk_engine.py
│   │   │   ├── rule_engine.py
│   │   │   └── statistical_analysis.py
│   │   ├── models/
│   │   │   └── schemas.py
│   │   ├── utils/
│   │   │   └── generate_sample_data.py
│   │   ├── config.py
│   │   ├── database.py
│   │   └── main.py
│   ├── requirements.txt
│   ├── .env.example
│   └── Dockerfile
│
├── sample_data/
│   └── sample_survey.csv
│
├── docker-compose.yml
└── README.md
```

---

## Local Setup & Quickstart

### Prerequisites
- Python 3.10+
- Node.js 18+ and npm
- (Optional) MongoDB 6.0+ (Fallback in-memory storage activates automatically if absent)
- (Optional) Gemini API Key for LLM explanations

### 1. Environment Configuration
Create `backend/.env` (or copy from `backend/.env.example`):
```env
GEMINI_API_KEY=your_gemini_api_key_here
MONGODB_URI=mongodb://localhost:27017
DATABASE_NAME=surveytrust
HOST=0.0.0.0
PORT=8000
```

### 2. Backend Setup
```bash
cd backend

# Create virtual environment (optional)
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run the FastAPI server
uvicorn app.main:app --reload --port 8000
```
Backend will be available at: `http://localhost:8000` (Swagger docs at `/docs`).

### 3. Frontend Setup
```bash
cd frontend

# Install dependencies
npm install

# Start Vite dev server
npm run dev
```
Frontend will be available at: `http://localhost:5173`.

---

## Docker Deployment

To launch the full stack (Frontend, Backend, and MongoDB) with a single command:

```bash
docker-compose up --build
```

---

## Step-by-Step Hackathon Demo Walkthrough

1. **Launch SurveyTrust AI**: Open `http://localhost:5173`. The application auto-initializes with the *Student Satisfaction Survey* demo dataset.
2. **Review Overview Dashboard**: Observe the top 7 KPI summary cards (Total 1,050 rows, ~850 Trusted, ~100 Review, ~70 Suspicious, ~20 Invalid, 84.2% Trust Score).
3. **Upload Survey Workflow**:
   - Navigate to **Upload Survey**.
   - Drag & drop `sample_data/sample_survey.csv`.
   - Inspect the auto-inferred column semantics and 10-row dataset preview.
   - Click **Analyze Survey** and watch the animated 7-stage ML pipeline execute.
4. **Explore Response Analysis Grid**:
   - Navigate to **Response Analysis**.
   - Filter by status (e.g. *Duplicates*, *ML Anomalies*, *Speeders*).
   - Search by Response ID.
5. **Inspect Deep Response Evidence (Flagship View)**:
   - Click on a flagged response (e.g. `R0851` or `R0901`).
   - Examine the SVG Radial Trust/Risk Gauge.
   - Review the multi-signal evidence cards (Duplicate %, ML Anomaly %, Speed %, Straight-Line %).
   - Read the explainable AI summary and recommendation.
   - Click **Mark Trusted** or **Mark Invalid** to test human-in-the-loop audit recording.
6. **Analytics & AI Executive Report**:
   - Navigate to **Analytics & Reports**.
   - View before vs. after validation improvements.
   - Click **Generate AI Report** to produce an executive synthesis.
   - Click **Download Report (JSON)** to export the verified data package.
7. **Inspect AI Insights & Rules**:
   - Navigate to **AI Insights** for survey health breakdown.
   - Navigate to **Data Quality Rules** to create custom range or required constraints.

---

## License & Attribution
Developed for Hackathons by the SurveyTrust AI Team. Powered by Google Gemini 2.5 Flash and Scikit-learn.
