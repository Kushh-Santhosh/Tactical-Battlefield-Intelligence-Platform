🛰️ Tactical Battlefield Intelligence Platform

AI-powered military vehicle detection, battlefield surveillance, tactical analytics, and real-time command dashboard.

⸻

📌 Overview

The Tactical Battlefield Intelligence Platform is an AI-powered battlefield surveillance and decision-support system designed to detect, classify, and monitor military vehicles in real time.

The platform combines computer vision, tactical visualization, and AI-assisted analysis into a modern command-and-control dashboard inspired by real military monitoring systems.

It supports:

* 🎥 Live webcam detection
* 🖼️ Static image intelligence
* 🚛 Military vehicle recognition
* 📡 Radar visualization
* 📈 Telemetry analytics
* 🤖 AI explainability using Google Gemini
* ☁️ Roboflow cloud model integration
* ⚡ Local YOLOv8 fallback detection

⸻

✨ Features

Real-Time AI Detection

* Live webcam surveillance
* Image upload detection
* High-speed inference
* Automatic object tracking
* Bounding box visualization
* Confidence scoring

⸻

Tactical Dashboard

* Battlefield HUD
* Live radar sweep
* Telemetry monitoring
* Detection timeline
* AI performance metrics
* Diagnostics panel
* Explainability dashboard

⸻

Military Vehicle Recognition

Supports detection of:

* Main Battle Tank (MBT)
* Infantry Fighting Vehicle (IFV)
* Armored Personnel Carrier (APC)
* Military Truck
* Engineering Vehicle
* Self Propelled Artillery
* Recon Vehicle
* Air Defense Vehicle
* Humvee
* Unknown Vehicles

⸻

AI Explainability

Google Gemini provides:

* Scene description
* Threat assessment
* Detection summary
* Tactical observations
* Battlefield intelligence reports

⸻

Roboflow Integration

Supports custom military datasets for:

* Higher accuracy
* Military-specific classes
* Cloud inference
* Automatic fallback to local YOLOv8

⸻

🏗️ System Architecture

                    Webcam / Image Upload
                             │
                             ▼
                  FastAPI Backend API
                             │
        ┌────────────────────┴──────────────────┐
        │                                       │
        ▼                                       ▼
 Roboflow Military Model                 YOLOv8 Local Model
        │                                       │
        └────────────────────┬──────────────────┘
                             ▼
                    Object Tracking
                             ▼
                   Detection Pipeline
                             ▼
          Google Gemini Tactical Analysis
                             ▼
             React Tactical Command HUD

⸻

🛠 Tech Stack

Frontend

* React
* TypeScript
* Vite
* Tailwind CSS

Backend

* FastAPI
* Python
* OpenCV
* ONNX Runtime
* SQLite

AI

* YOLOv8
* Google Gemini API
* Roboflow Inference API

⸻

📂 Project Structure

backend/
 ├── app/
 │    ├── api/
 │    ├── services/
 │    ├── db/
 │    └── core/
 │
frontend/
 ├── src/
 │    ├── components/
 │    ├── context/
 │    └── assets/
 │
README.md
docker-compose.yml

⸻

🚀 Getting Started

1. Clone Repository

git clone https://github.com/Kushh-Santhosh/Tactical-Battlefield-Intelligence-Platform.git
cd Tactical-Battlefield-Intelligence-Platform

⸻

2. Backend Setup

cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt

⸻

3. Frontend Setup

cd frontend
npm install
npm run dev

⸻

4. Start Backend

uvicorn app.main:app --reload

⸻

5. Open Dashboard

Frontend

http://localhost:3000

Backend

http://localhost:8000

Swagger

http://localhost:8000/docs

⸻

🔑 Environment Variables

Create a .env file inside the backend folder.

GOOGLE_API_KEY=YOUR_GOOGLE_GEMINI_API_KEY
ROBOFLOW_API_KEY=YOUR_ROBOFLOW_API_KEY
ROBOFLOW_PROJECT=YOUR_PROJECT_NAME
ROBOFLOW_VERSION=1

⸻

📸 Screenshots

Tactical Dashboard

(Add Screenshot Here)

⸻

Webcam Detection

(Add Screenshot Here)

⸻

Image Upload Detection

(Add Screenshot Here)

⸻

AI Explainability

(Add Screenshot Here)

⸻

🔮 Future Improvements

* Thermal camera support
* Drone surveillance
* Multi-camera tracking
* Battlefield heatmaps
* Face recognition
* Automatic target prioritization
* Live map integration
* NATO military datasets
* Edge AI deployment
* Cloud synchronization

⸻

👨‍💻 Author

Kushal Santhosh

B.Tech Information Technology

CMR University

GitHub

https://github.com/Kushh-Santhosh

⸻

⭐ Support

If you found this project useful, consider giving it a ⭐ on GitHub.

It helps the project reach more developers and motivates future improvements.
