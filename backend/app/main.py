import os
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import db_manager
from app.api import upload, surveys, responses, analytics, insights, rules, reviews, settings as settings_api, demo

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("surveytrust")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Connect to DB and seed demo data if empty
    logger.info("Starting up SurveyTrust AI Backend Service...")
    db_manager.connect()
    
    # Auto-initialize demo dataset if no surveys exist
    try:
        if db_manager.surveys.count_documents({}) == 0:
            logger.info("No surveys found in database. Pre-loading Student Satisfaction Survey demo dataset...")
            await demo.load_demo_survey()
            logger.info("Demo dataset successfully loaded.")
    except Exception as e:
        logger.warning("Could not auto-seed demo survey on startup: %s", str(e))
        
    yield
    logger.info("Shutting down SurveyTrust AI Backend Service...")

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Intelligent Survey Data Validation & Trust Scoring Platform",
    version="1.0.0",
    lifespan=lifespan
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In hackathon environment allow all origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Routers
app.include_router(upload.router, prefix=settings.API_V1_STR, tags=["Upload"])
app.include_router(surveys.router, prefix=settings.API_V1_STR, tags=["Surveys"])
app.include_router(responses.router, prefix=settings.API_V1_STR, tags=["Responses"])
app.include_router(analytics.router, prefix=settings.API_V1_STR, tags=["Analytics"])
app.include_router(insights.router, prefix=settings.API_V1_STR, tags=["AI Insights"])
app.include_router(rules.router, prefix=settings.API_V1_STR, tags=["Data Quality Rules"])
app.include_router(reviews.router, prefix=settings.API_V1_STR, tags=["Human Review"])
app.include_router(settings_api.router, prefix=settings.API_V1_STR, tags=["Settings"])
app.include_router(demo.router, prefix=settings.API_V1_STR, tags=["Demo"])

@app.get("/")
async def root():
    return {
        "service": settings.PROJECT_NAME,
        "tagline": "Intelligent Survey Data Validation & Trust Scoring Platform",
        "status": "online",
        "version": "1.0.0",
        "docs_url": "/docs"
    }

@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "database_connected": db_manager.is_connected_to_mongo,
        "gemini_configured": bool(settings.GEMINI_API_KEY)
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=True)
