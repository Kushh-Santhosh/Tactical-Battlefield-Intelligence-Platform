# AI Battlefield Vehicle Recognition & Situational Awareness System

This platform is a production-quality web application demonstrating an AI-powered tactical decision-support dashboard for battlefield vehicle recognition. It provides real-time detection, tracking, analysis, and tactical mapping using a futuristic glassmorphic HUD military aesthetic.

## Features

- **Futuristic Tactical HUD**: A dark military-grade command-center theme with green overlays, grid patterns, and dynamic radar scanners.
- **Dual-Mode AI Engine**:
  - *Simulation Mode*: Runs a high-fidelity stateful model tracker generating vehicle speeds, headings, orientations, coordinates, and laser range finder readings.
  - *ONNX Mode*: Provides a plug-and-play stub interface for loading real custom YOLO models via ONNX Runtime.
- **Sensor Status Diagnostics**: Real-time EO camera link overlaid on top of simulated Thermal, Radar, GPS, IMU, and Laser Rangefinder sensor telemetry.
- **Tactical Battlefield Map**: SVG mapping displaying active threats (red vector arrows and trails), friendly units (blue icons), safe camera cones, and restricted zones.
- **AI Explainability**: Generates visual recognition correlation matrices explaining classification features (hull, tread shapes, weapon configurations).
- **Frame Playback Replay**: Permits scrubbing through telemetry buffer frame-by-frame for post-incident intelligence debriefings.
- **Intelligence Reports**: Exportable data summaries available in PDF (ReportLab generated), CSV, and JSON structures.

---

## Getting Started

### 1. Build and Run via Docker Compose (Recommended)

Orchestrate the entire platform (FastAPI backend + React/Nginx frontend) in two steps:

```bash
# Clone/Navigate to project root and launch containers
docker-compose up --build
```

- Access **HUD Dashboard**: `http://localhost:3000`
- Access **API Docs**: `http://localhost:8000/docs`

---

### 2. Manual Development Setup

If running locally on a laptop without Docker:

#### Backend (Python FastAPI)

1. Create and activate a Python virtual environment:
   ```bash
   cd backend
   python -m venv venv
   source venv/bin/activate
   ```
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Start the FastAPI server:
   ```bash
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```

#### Frontend (React + TypeScript)

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install Node packages:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Access the client at `http://localhost:3000` (requests are automatically proxied to the backend at port 8000).

---

## Directory Structure

```
├── backend/
│   ├── app/
│   │   ├── api/          # FastAPI Router & endpoints
│   │   ├── core/         # Settings configuration
│   │   ├── db/           # SQLAlchemy & SQLite schemas
│   │   └── services/     # AI detector engine & PDF report services
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/   # HUD components (Map, Radar, Settings, Explainability)
│   │   ├── context/      # Telemetry state context (WebSocket & fallback)
│   │   ├── App.tsx       # Layout Grid manager
│   │   └── main.tsx      # Bootstrapping React
│   ├── tailwind.config.js
│   ├── vite.config.ts
│   └── Dockerfile
└── docker-compose.yml
```

---

## Integration Guidelines

To deploy a custom military vehicle detection model (YOLOv8 ONNX, etc.):
1. Export your custom model weight checkpoints to `.onnx` format.
2. Place the file inside the backend filesystem (e.g. `backend/data/weights/custom_yolo.onnx`).
3. Calibrate the ONNX model loader inside `backend/app/services/detector.py` under the `initialize_onnx` function.
4. Toggle settings to sync detection output coordinates directly to the frontend WebSocket stream.
