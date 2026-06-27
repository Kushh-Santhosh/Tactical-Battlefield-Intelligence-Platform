import asyncio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.db.session import engine, Base
from app.api.endpoints import router as api_router, telemetry_streamer

# Create SQLite Database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json"
)

# Set CORS origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include main endpoints
app.include_router(api_router, prefix=settings.API_V1_STR)

# Start telemetry background thread on app boot
telemetry_task = None

@app.on_event("startup")
async def startup_event():
    global telemetry_task
    # Start the continuous simulation websocket broadcaster
    telemetry_task = asyncio.create_task(telemetry_streamer())

@app.on_event("shutdown")
async def shutdown_event():
    global telemetry_task
    if telemetry_task:
        telemetry_task.cancel()

@app.get("/")
def read_root():
    return {"message": "AI Battlefield Vehicle Recognition API. Operational."}
