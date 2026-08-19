import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from backend.app.core.config import settings
from backend.app.core.database import engine, Base
from backend.app.api.routes import router as api_router

# Auto-create all SQLAlchemy database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    description=settings.PROJECT_SUBTITLE,
    version=settings.VERSION,
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount API routes
app.include_router(api_router, prefix=settings.API_PREFIX)

# Static reports folder
if os.path.exists(settings.REPORTS_DIR):
    app.mount("/static/reports", StaticFiles(directory=settings.REPORTS_DIR), name="reports")

@app.get("/")
def root():
    return {
        "platform": settings.PROJECT_NAME,
        "subtitle": settings.PROJECT_SUBTITLE,
        "organization": "National Statistical Office (NSO) | MoSPI, Government of India",
        "status": "OPERATIONAL",
        "docs": "/docs",
        "api_prefix": settings.API_PREFIX
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.app.main:app", host="0.0.0.0", port=8000, reload=True)
