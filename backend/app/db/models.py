from sqlalchemy import Column, Integer, String, Float, DateTime, JSON
from datetime import datetime
from app.db.session import Base

class DetectionLog(Base):
    __tablename__ = "detection_logs"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    vehicle_type = Column(String, index=True)
    confidence = Column(Float)
    tracking_id = Column(Integer, index=True)
    orientation = Column(String)  # e.g., "Front-Left", "Rear", etc.
    heading = Column(Float)       # 0 to 360 degrees
    speed = Column(Float)         # in km/h
    distance = Column(Float)      # in meters
    bbox = Column(JSON)           # [x, y, w, h] as percentages or pixels
    explainability = Column(String)
    sensor_source = Column(String, default="EO Camera") # EO, Thermal, Radar

class EventLog(Base):
    __tablename__ = "event_logs"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    event_type = Column(String, index=True) # e.g., "DETECTION", "SYSTEM", "ALERT"
    message = Column(String)
    details = Column(String, nullable=True)

class UserSetting(Base):
    __tablename__ = "user_settings"

    key = Column(String, primary_key=True, index=True)
    value = Column(String)
