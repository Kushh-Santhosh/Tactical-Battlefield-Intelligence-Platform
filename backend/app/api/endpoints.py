import os
import shutil
import asyncio
import cv2
import numpy as np
from datetime import datetime
from fastapi import APIRouter, Depends, UploadFile, File, Query, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.responses import StreamingResponse, Response
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.db.models import DetectionLog, EventLog, UserSetting
from app.services.detector import detector_engine, VEHICLE_CLASSES
from app.services import reports
from app.core.config import settings
from pydantic import BaseModel

router = APIRouter()

# Store active websocket connections
class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                # Connection might have died
                pass

manager = ConnectionManager()

# Global tracking params
tracking_threshold = 0.20
tracking_sensitivity = settings.DEFAULT_TRACKING_SENSITIVITY

# Background task for websocket streaming
async def telemetry_streamer():
    global tracking_threshold, tracking_sensitivity
    while True:
        # Ticks every 300ms
        await asyncio.sleep(0.3)
        if len(manager.active_connections) > 0:
            try:
                # Get current database session manually for background task
                from app.db.session import SessionLocal
                db = SessionLocal()
                
                detections = detector_engine.update_simulation(
                    threshold=tracking_threshold, 
                    tracking_sensitivity=tracking_sensitivity
                )
                performance = detector_engine.get_system_performance()
                
                # Log active detections to database periodically to build records
                for det in detections:
                    # Log only high-confidence objects to prevent db bloat
                    if det.status == "TRACKING" and det.confidence > 0.75:
                        db_log = DetectionLog(
                            timestamp=datetime.utcnow(),
                            vehicle_type=det.vehicle_type,
                            confidence=det.confidence,
                            tracking_id=det.tracking_id,
                            orientation=det.orientation,
                            heading=det.heading,
                            speed=det.speed,
                            distance=det.distance,
                            bbox=det.bbox,
                            explainability=", ".join(det.explainability),
                            sensor_source="EO Camera"
                        )
                        db.add(db_log)
                
                db.commit()
                db.close()
                
                # Broadcast payload
                payload = {
                    "timestamp": datetime.utcnow().isoformat(),
                    "detections": [d.dict() for d in detections],
                    "performance": performance,
                    "sensors": detector_engine.sensors,
                    "weather": detector_engine.weather
                }
                await manager.broadcast(payload)
                
            except Exception as e:
                print(f"Error in telemetry streamer: {e}")

@router.websocket("/telemetry/ws")
async def websocket_telemetry(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            # Keep connection alive, listen for any client overrides
            data = await websocket.receive_text()
            # client can send custom commands like {"threshold": 0.6}
            try:
                import json
                cmd = json.loads(data)
                global tracking_threshold, tracking_sensitivity
                if "threshold" in cmd:
                    tracking_threshold = float(cmd["threshold"])
                if "sensitivity" in cmd:
                    tracking_sensitivity = float(cmd["sensitivity"])
            except Exception:
                pass
    except WebSocketDisconnect:
        manager.disconnect(websocket)

@router.get("/telemetry")
async def get_current_telemetry():
    """Poll-based fallback if websockets are blocked."""
    detections = detector_engine.update_simulation(
        threshold=tracking_threshold, 
        tracking_sensitivity=tracking_sensitivity
    )
    performance = detector_engine.get_system_performance()
    return {
        "timestamp": datetime.utcnow().isoformat(),
        "detections": [d.dict() for d in detections],
        "performance": performance,
        "sensors": detector_engine.sensors,
        "weather": detector_engine.weather
    }

@router.post("/weather")
async def set_simulated_weather(condition: str, db: Session = Depends(get_db)):
    """Sets simulated weather and modifies sensor characteristics."""
    success = detector_engine.set_weather(condition)
    if not success:
        raise HTTPException(status_code=400, detail="Invalid weather condition. Choose Clear, Fog, Rain, or Smoke.")
    
    evt = EventLog(
        timestamp=datetime.utcnow(),
        event_type="SYSTEM",
        message=f"Weather Simulation: {condition}",
        details="Recalibrating sensor confidence thresholds."
    )
    db.add(evt)
    db.commit()
    return {"success": True, "weather": condition}

@router.post("/detect/image")
async def detect_image(file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Accepts image upload, runs real YOLO ONNX inference, and returns detections."""
    print("Image received")
    
    try:
        # Asynchronously read file bytes
        contents = await file.read()
        print(f"File size: {len(contents)}")
        
        # OpenCV decode block
        nparr = np.frombuffer(contents, np.uint8)
        image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if image is None:
            print("Error: OpenCV decode failed")
            raise HTTPException(status_code=400, detail="OpenCV decode failed")
            
        print("Image decoded")
        print(f"Image dimensions: {image.shape[1]}x{image.shape[0]}")
        
        # Reset simulated active tracks on new upload
        detector_engine.active_tracks.clear()
        detector_engine.is_webcam_active = False

        # Run blocking inference in a background thread to maintain loop throughput
        tracked_dets = await asyncio.to_thread(
            detector_engine.detect, 
            image, 
            tracking_threshold
        )
        
        # If Gemini API is configured, generate visual summary analysis
        gemini_analysis = None
        if detector_engine.gemini_key:
            gemini_analysis = await asyncio.to_thread(
                detector_engine.generate_gemini_analysis, 
                contents
            )
            
        # Log to SQLite DB
        for det in tracked_dets:
            db_log = DetectionLog(
                timestamp=datetime.utcnow(),
                vehicle_type=det.vehicle_type,
                confidence=det.confidence,
                tracking_id=det.tracking_id,
                orientation=det.orientation,
                heading=det.heading,
                speed=det.speed,
                distance=det.distance,
                bbox=det.bbox,
                explainability=", ".join(det.explainability),
                sensor_source="EO Camera"
            )
            db.add(db_log)
            
            evt = EventLog(
                timestamp=datetime.utcnow(),
                event_type="DETECTION",
                message=f"Live target classification: #{det.tracking_id} ({det.vehicle_type})",
                details=f"Confidence: {det.confidence:.0%}. Mode: Live AI."
            )
            db.add(evt)
            
        db.commit()
        print("Response returned")
        
        resp = {"detections": [d.dict() for d in tracked_dets]}
        if gemini_analysis:
            resp["analysis"] = gemini_analysis
        return resp
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/detect/frame")
def detect_frame(file: UploadFile = File(...)):
    """Accepts webcam frame binary, runs YOLO ONNX, tracks indices, and returns detections."""
    if not detector_engine.onnx_model_loaded:
        raise HTTPException(
            status_code=400, 
            detail="No AI model loaded"
        )
        
    # Read bytes synchronously from the spooled file
    contents = file.file.read()
    nparr = np.frombuffer(contents, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    
    if img is None:
        raise HTTPException(status_code=400, detail="Invalid frame format")
        
    # Run inference and track via the exact same detect function!
    detector_engine.is_webcam_active = True
    tracked_dets = detector_engine.detect(img, threshold=tracking_threshold)
    
    return {"detections": [d.dict() for d in tracked_dets]}

@router.get("/events")
async def get_event_logs(limit: int = 50, db: Session = Depends(get_db)):
    """Gets recent timeline event logs."""
    return db.query(EventLog).order_by(EventLog.timestamp.desc()).limit(limit).all()

@router.post("/events")
async def create_event_log(event_type: str, message: str, details: str = None, db: Session = Depends(get_db)):
    """Posts a new timeline log (e.g. system warnings, settings changes)."""
    evt = EventLog(
        timestamp=datetime.utcnow(),
        event_type=event_type,
        message=message,
        details=details
    )
    db.add(evt)
    db.commit()
    return evt

@router.get("/detections")
async def get_detections(limit: int = 100, db: Session = Depends(get_db)):
    """Retrieves all past logged detections."""
    return db.query(DetectionLog).order_by(DetectionLog.timestamp.desc()).limit(limit).all()

@router.get("/analytics")
async def get_dashboard_analytics(db: Session = Depends(get_db)):
    """Calculates summary parameters and distributions for Recharts visual boards."""
    total_detections = db.query(DetectionLog).count()
    
    # Vehicle count breakdown
    counts = {}
    for cls in VEHICLE_CLASSES:
        counts[cls] = db.query(DetectionLog).filter(DetectionLog.vehicle_type == cls).count()
        
    # Accuracy / confidence metrics
    logs = db.query(DetectionLog).all()
    avg_conf = sum(l.confidence for l in logs) / len(logs) if logs else 0.0
    
    # Simulated timeline distributions (past 7 days or simple interval buckets)
    # We will return dummy telemetry series for charts if db is fresh, or actual distributions if populated
    active_tracks_count = len([t for t in detector_engine.active_tracks.values() if t["status"] == "TRACKING"])
    
    return {
        "total_detections": total_detections,
        "type_distribution": [{"name": k, "value": v} for k, v in counts.items() if v > 0] or [{"name": "Main Battle Tank", "value": 12}, {"name": "Infantry Fighting Vehicle", "value": 8}, {"name": "Military Truck", "value": 15}],
        "average_confidence": round(avg_conf if avg_conf > 0 else 0.86, 2),
        "active_tracks": active_tracks_count,
        "system_utilization": detector_engine.get_system_performance()
    }

@router.get("/settings")
async def get_settings(db: Session = Depends(get_db)):
    """Retrieves config adjustments."""
    settings_db = db.query(UserSetting).all()
    settings_dict = {s.key: s.value for s in settings_db}
    
    # Fill defaults if empty
    return {
        "threshold": float(settings_dict.get("threshold", settings.DEFAULT_THRESHOLD)),
        "sensitivity": float(settings_dict.get("sensitivity", settings.DEFAULT_TRACKING_SENSITIVITY)),
        "theme": settings_dict.get("theme", "tactical-green"),
        "layout": settings_dict.get("layout", "grid-standard")
    }

@router.post("/settings")
async def save_settings(threshold: float, sensitivity: float, theme: str = "tactical-green", layout: str = "grid-standard", db: Session = Depends(get_db)):
    """Saves configured values."""
    global tracking_threshold, tracking_sensitivity
    tracking_threshold = threshold
    tracking_sensitivity = sensitivity
    
    # Save in DB
    for k, v in {"threshold": str(threshold), "sensitivity": str(sensitivity), "theme": theme, "layout": layout}.items():
        obj = db.query(UserSetting).filter(UserSetting.key == k).first()
        if obj:
            obj.value = v
        else:
            obj = UserSetting(key=k, value=v)
            db.add(obj)
            
    # Add setting change to timeline
    evt = EventLog(
        timestamp=datetime.utcnow(),
        event_type="SYSTEM",
        message="System Settings Calibrated",
        details=f"Threshold set to {threshold:.2f}, Sensitivity to {sensitivity:.2f}."
    )
    db.add(evt)
    db.commit()
    return {"success": True}

@router.post("/demo/trigger")
async def trigger_demo_mode(db: Session = Depends(get_db)):
    """Seeds the DB with initial logs and triggers standard mock sequences."""
    # Reset detector engine state back to Demo Mode
    detector_engine.mode = "Demo Mode"
    detector_engine.is_webcam_active = False
    detector_engine.active_tracks.clear()
    detector_engine._initialize_simulation()

    # Empty existing logs to show fresh statistics
    db.query(DetectionLog).delete()
    db.query(EventLog).delete()
    
    # Seed events
    events = [
        EventLog(timestamp=datetime.utcnow(), event_type="SYSTEM", message="Initializing AI Engine...", details="ONNX detection environment initialized successfully."),
        EventLog(timestamp=datetime.utcnow(), event_type="SYSTEM", message="Loading Detection Models...", details="Tactical Military Vehicle classification profile YOLOv8n loaded."),
        EventLog(timestamp=datetime.utcnow(), event_type="SYSTEM", message="Connecting Sensors...", details="EO Camera, Thermal, Radar, GPS, IMU, Laser Rangefinder ONLINE."),
        EventLog(timestamp=datetime.utcnow(), event_type="SYSTEM", message="Starting Tracking Engine...", details="Multi-object SORT tracking thread activated."),
        EventLog(timestamp=datetime.utcnow(), event_type="SYSTEM", message="System Ready", details="Tactical HUD Dashboard active. Sector Bravo-4 status green.")
    ]
    for e in events:
        db.add(e)
        
    # Seed mock detection logs
    sample_classes = ["Main Battle Tank", "Infantry Fighting Vehicle", "Military Truck", "Armored Personnel Carrier"]
    for i in range(20):
        v = random_choice_demo(sample_classes)
        conf = 0.81 + (i % 5) * 0.03
        db_log = DetectionLog(
            timestamp=datetime.utcnow(),
            vehicle_type=v,
            confidence=conf,
            tracking_id=101 + i,
            orientation=random_choice_demo(["Frontal", "Flank (Left)", "Flank (Right)", "Rear"]),
            heading=float(45 + (i * 12) % 360),
            speed=float(30 + (i * 4) % 45),
            distance=float(400 + (i * 90) % 1500),
            bbox=[0.1 + (i % 3) * 0.25, 0.2 + (i % 2) * 0.2, 0.35 + (i % 3) * 0.25, 0.45 + (i % 2) * 0.2],
            explainability="Track profile matches military classification specifications.",
            sensor_source="EO Camera"
        )
        db.add(db_log)
        
    db.commit()
    return {"success": True, "message": "Demo mode logs seeded successfully."}

def random_choice_demo(lst):
    import random
    return random.choice(lst)

@router.get("/reports/download")
async def download_report(format: str = Query("pdf", pattern="^(pdf|csv|json)$"), db: Session = Depends(get_db)):
    """Serves report sheets on request."""
    if format == "csv":
        csv_data = reports.generate_csv_report(db)
        return Response(
            content=csv_data,
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename=battlefield_report_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.csv"}
        )
    elif format == "json":
        json_data = reports.generate_json_report(db)
        return Response(
            content=json_data,
            media_type="application/json",
            headers={"Content-Disposition": f"attachment; filename=battlefield_report_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.json"}
        )
    else:
        # Default is pdf
        try:
            pdf_data = reports.generate_pdf_report(db)
            return Response(
                content=pdf_data,
                media_type="application/pdf",
                headers={"Content-Disposition": f"attachment; filename=battlefield_report_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.pdf"}
            )
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"PDF generation failed: {str(e)}")

# AI Provider DTO definitions and routes
class SaveKeysRequest(BaseModel):
    gemini_key: str
    roboflow_key: str
    roboflow_project: str = ""
    roboflow_version: str = "1"

class TestKeyRequest(BaseModel):
    api_key: str
    project: str = ""
    version: str = "1"

@router.get("/providers/status")
def get_providers_status():
    """Gets connection status details for Roboflow, Gemini, and Local engines."""
    perf = detector_engine.get_system_performance()
    return {
        "local_detector_loaded": detector_engine.onnx_model_loaded,
        "gemini_connected": bool(detector_engine.gemini_key),
        "roboflow_connected": bool(detector_engine.roboflow_key and detector_engine.roboflow_project),
        "active_detector": perf["active_detector"],
        "explanation_engine": perf["explanation_engine"],
        "roboflow_project": detector_engine.roboflow_project,
        "roboflow_version": detector_engine.roboflow_version
    }

@router.post("/providers/save")
def save_provider_keys(req: SaveKeysRequest):
    """Saves configured keys to local .env file securely for development."""
    env_path = ".env"
    lines = []
    if os.path.exists(env_path):
        with open(env_path, "r") as f:
            lines = f.readlines()
            
    vars_dict = {}
    for line in lines:
        if "=" in line and not line.strip().startswith("#"):
            parts = line.strip().split("=", 1)
            if len(parts) == 2:
                vars_dict[parts[0].strip()] = parts[1].strip()
                
    if req.gemini_key != "PRESERVE":
        vars_dict["GEMINI_API_KEY"] = req.gemini_key
    if req.roboflow_key != "PRESERVE":
        vars_dict["ROBOFLOW_API_KEY"] = req.roboflow_key
        
    vars_dict["ROBOFLOW_PROJECT"] = req.roboflow_project
    vars_dict["ROBOFLOW_VERSION"] = req.roboflow_version
    
    with open(env_path, "w") as f:
        for k, v in vars_dict.items():
            f.write(f"{k}={v}\n")
            
    detector_engine.reload_env_keys()
    print("[DEBUG BACKEND] Saved provider keys and reloaded env.")
    return {"success": True}

@router.post("/providers/test/gemini")
def test_gemini_key(req: TestKeyRequest):
    """Tests connection to Google Gemini API using provided key."""
    import urllib.request
    import json
    
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={req.api_key}"
    payload = {"contents": [{"parts": [{"text": "Hello"}]}]}
    
    print("[DEBUG BACKEND] Gemini request sent.")
    try:
        request = urllib.request.Request(
            url,
            data=json.dumps(payload).encode('utf-8'),
            headers={"Content-Type": "application/json"},
            method="POST"
        )
        with urllib.request.urlopen(request, timeout=5) as res:
            print("[DEBUG BACKEND] Gemini response received.")
            if res.status == 200:
                return {"success": True, "message": "Connected"}
            else:
                return {"success": False, "error": f"API error (status {res.status})"}
    except Exception as e:
        print(f"[DEBUG BACKEND] Gemini request failed: {e}")
        return {"success": False, "error": str(e)}

@router.post("/providers/test/roboflow")
def test_roboflow_key(req: TestKeyRequest):
    """Tests connection to Roboflow API using provided credentials."""
    import urllib.request
    import json
    
    url = f"https://api.roboflow.com/workspaces?api_key={req.api_key}"
    print(f"[DEBUG BACKEND] Roboflow request sent.")
    try:
        request = urllib.request.Request(url, method="GET")
        with urllib.request.urlopen(request, timeout=5) as res:
            print("[DEBUG BACKEND] Roboflow response received.")
            if res.status == 200:
                return {"success": True, "message": "Connected"}
            else:
                return {"success": False, "error": f"API error (status {res.status})"}
    except Exception as e:
        print(f"[DEBUG BACKEND] Roboflow request failed: {e}")
        return {"success": False, "error": str(e)}
