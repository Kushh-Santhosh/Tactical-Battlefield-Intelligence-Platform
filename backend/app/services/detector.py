import time
import math
import random
import os
from typing import Dict, List, Any, Optional
from datetime import datetime
import numpy as np
import cv2
from pydantic import BaseModel
from dotenv import load_dotenv

# Supported vehicle classes
VEHICLE_CLASSES = [
    "Main Battle Tank",
    "Infantry Fighting Vehicle",
    "Armored Personnel Carrier",
    "Self Propelled Artillery",
    "Armored Car",
    "Military Truck",
    "Engineering Vehicle",
    "Civilian Vehicle",
    "Unknown Vehicle"
]

EXPLAINABILITY_FEATURES = {
    "Main Battle Tank": [
        "Continuous track tread profile indicating heavy tracked mechanical propulsion.",
        "Heavy hull aspect ratio with highly angled glacis plate protection geometries.",
        "360-degree rotating turret base housing a large-caliber long-barrel barrel silhouette.",
        "Low ground clearance with high length-to-width chassis proportion."
    ],
    "Infantry Fighting Vehicle": [
        "High-mobility tracked or multi-axle wheeled chassis system.",
        "Medium-scale turret ring carrying autocannon and telemetry sensor pods.",
        "Angled modular side panels and rear crew exit door frame structures.",
        "Proportions match transport-reconnaissance profile template."
    ],
    "Armored Personnel Carrier": [
        "Symmetric wheeled (6x6 or 8x8) or tracked chassis layout with high hull volume.",
        "Pintle mount or small remote camera sensor dome on the roof centerline.",
        "Vertical or slightly sloped armored side plate structure.",
        "Wide wheel spacing with high ground clearance profile."
    ],
    "Self Propelled Artillery": [
        "Extremely long barrel silhouette terminating in a heavy muzzle brake structure.",
        "Large box-shaped rear turret housing high-elevation recoil mechanisms.",
        "Tracked chassis with rear spade anchor and stabilizer brackets.",
        "Large thermal engine deck signatures located on forward or side sections."
    ],
    "Armored Car": [
        "Compact 4x4 or 6x6 run-flat tires with reinforced hubs.",
        "Lightweight angular plating with high-mobility wheelbase.",
        "Top-mounted camera sensors, antennas, or light observation equipment."
    ],
    "Military Truck": [
        "Multi-axle heavy flatbed or canvas-covered cargo bed structure.",
        "High chassis clearance with heavy leaf-spring suspension profiles.",
        "Standard truck cabin silhouette painted in matte tactical base coat."
    ],
    "Engineering Vehicle": [
        "Specialized structural attachments (blade, crane boom, hydraulic bucket).",
        "Visible hydraulic cylinders, high-pressure hose routings, and structural braces.",
        "Heavy utility tracked or wheeled tractor chassis footprint."
    ],
    "Civilian Vehicle": [
        "Commercial sedan, pickup, or SUV body panels with reflective paint.",
        "Light passenger wheels and standard street tires without armored hubs.",
        "Symmetric civilian lighting clusters (headlights/taillights) and clear window glass."
    ],
    "Unknown Vehicle": [
        "Visual aspect ratio obstructed by terrain elements, foliage, or smoke.",
        "Low resolution or high image noise levels preventing profile classification.",
        "Morphological structure does not match standard classification templates."
    ],
    "Car": [
        "Four-wheeled passenger layout.",
        "Standard civilian chassis dimensions.",
        "No ballistic shielding panels identified."
    ],
    "Truck": [
        "Large multi-axle freight profile.",
        "Standard cargo cab and bed profile.",
        "Non-military chassis and civilian logistics signature."
    ],
    "Bus": [
        "Elongated high-capacity passenger profile.",
        "Flat slab-sided structure.",
        "Standard civilian commuter bus configuration."
    ],
    "Person": [
        "Bipedal humanoid silhouette and motion signature.",
        "Thermal profile matches standard biological signatures."
    ],
    "Motorcycle": [
        "Two-wheeled vehicle signature.",
        "Compact profile with exposed operator mount."
    ],
    "Bicycle": [
        "Lightweight two-wheeled structural frame.",
        "Human-powered propulsion motion profile."
    ],
    "Air Defense Vehicle": [
        "Radome tracker structure or vertical missile launch tubes.",
        "High-mobility radar assembly signature.",
        "Reinforced chassis base with stabilizer jacks."
    ],
    "Recon Vehicle": [
        "Lightweight armored hull with multiple telemetry sensor masts.",
        "Exposed communication dishes or electro-optical turret pods.",
        "Compact tire pattern or low-profile tracked design."
    ],
    "Humvee": [
        "Wide-track wheel configuration with low tactical cabin profile.",
        "Reinforced door structures and ring-mount turret frame.",
        "Distinct air intake snorkel or rear utility slope panels."
    ]
}

class DetectedObject(BaseModel):
    tracking_id: int
    vehicle_type: str
    confidence: float
    bbox: List[float]
    orientation: str
    heading: float
    speed: float
    distance: float
    tracking_duration: float
    last_seen: str
    status: str
    explainability: List[str]
    sensor_telemetry: Dict[str, Any]

def calculate_iou(box1, box2):
    x1 = max(box1[0], box2[0])
    y1 = max(box1[1], box2[1])
    x2 = min(box1[2], box2[2])
    y2 = min(box1[3], box2[3])
    
    inter_area = max(0.0, x2 - x1) * max(0.0, y2 - y1)
    box1_area = (box1[2] - box1[0]) * (box1[3] - box1[1])
    box2_area = (box2[2] - box2[0]) * (box2[3] - box2[1])
    
    union_area = box1_area + box2_area - inter_area
    if union_area <= 0.0:
        return 0.0
    return inter_area / union_area

class DetectionSystemState:
    def __init__(self):
        self.active_tracks: Dict[int, Dict[str, Any]] = {}
        self.next_track_id = 101
        self.system_status = "INITIALIZING"
        self.onnx_model_loaded = False
        self.model_path = ""
        self.fps = 30.0
        self.latency = 12.0
        self.start_time = time.time()
        self.last_update = time.time()
        
        self.weather = "Clear"
        self.mode = "Demo Mode"
        
        # Real-time state flags
        self.is_webcam_active = False
        self.last_live_frame_time = 0.0
        self.latest_live_detections: List[DetectedObject] = []
        
        # Load API keys from environment
        self.reload_env_keys()
        
        self.sensors = {
            "EO Camera": {
                "is_simulated": False, 
                "status": "ONLINE", 
                "readings": {"resolution": "1920x1080", "zoom": "4x", "optical_band": "Visible Light"}
            },
            "Thermal Camera (Simulated)": {
                "is_simulated": True, 
                "status": "ONLINE", 
                "readings": {"wavelength": "LWIR (8-14um)", "palette": "WhiteHot", "sensor_temp_k": 305.2}
            },
            "Radar (Simulated)": {
                "is_simulated": True, 
                "status": "ONLINE", 
                "readings": {"band": "X-Band", "sweep_rate": "60 RPM", "targets_in_sweep": 0}
            },
            "GPS (Simulated)": {
                "is_simulated": True, 
                "status": "ONLINE", 
                "readings": {"latitude": 34.0522, "longitude": -118.2437, "altitude_m": 242.5, "satellites": 9}
            },
            "IMU (Simulated)": {
                "is_simulated": True, 
                "status": "ONLINE", 
                "readings": {"roll": 0.5, "pitch": -1.2, "yaw": 184.6, "vibration_g": 0.04}
            },
            "Laser Rangefinder (Simulated)": {
                "is_simulated": True, 
                "status": "ONLINE", 
                "readings": {"laser_class": "Class 1M", "wavelength": "1550nm", "laser_temp_c": 24.5}
            }
        }
        
        default_weights = "app/weights/yolov8n.onnx"
        if os.path.exists(default_weights):
            self.initialize_onnx(default_weights)
            
        self._initialize_simulation()

    def reload_env_keys(self):
        # Locate and force load .env to fetch fresh UI updates without restart
        env_paths = [".env", "app/.env", "../.env"]
        loaded = False
        for p in env_paths:
            if os.path.exists(p):
                load_dotenv(p, override=True)
                loaded = True
                break
        if not loaded:
            load_dotenv(override=True)
            
        self.gemini_key = os.environ.get("GEMINI_API_KEY", "")
        self.roboflow_key = os.environ.get("ROBOFLOW_API_KEY", "")
        self.roboflow_project = os.environ.get("ROBOFLOW_PROJECT", "")
        self.roboflow_version = os.environ.get("ROBOFLOW_VERSION", "1")

    def _initialize_simulation(self):
        self.active_tracks.clear()
        vehicles = [
            {"type": "Main Battle Tank", "base_x": 0.35, "base_y": 0.45, "dx": 0.006, "dy": -0.003, "speed": 35.0, "heading": 145.0, "distance": 850.0},
            {"type": "Infantry Fighting Vehicle", "base_x": 0.65, "base_y": 0.25, "dx": -0.007, "dy": 0.004, "speed": 48.0, "heading": 310.0, "distance": 1200.0},
            {"type": "Military Truck", "base_x": 0.20, "base_y": 0.70, "dx": 0.008, "dy": 0.002, "speed": 60.0, "heading": 85.0, "distance": 450.0}
        ]
        for v in vehicles:
            tid = self.next_track_id
            self.next_track_id += 1
            self.active_tracks[tid] = {
                "id": tid,
                "type": v["type"],
                "x": v["base_x"],
                "y": v["base_y"],
                "dx": v["dx"],
                "dy": v["dy"],
                "speed": v["speed"],
                "heading": v["heading"],
                "distance": v["distance"],
                "confidence": 0.88 + random.random() * 0.1,
                "first_seen": time.time(),
                "last_seen": time.time(),
                "status": "TRACKING",
                "width": 0.12,
                "height": 0.09,
                "missed_frames": 0,
                "occlusion_timer": 0.0
            }

    def initialize_onnx(self, path: str) -> bool:
        self.model_path = path
        try:
            import onnxruntime as ort
            opts = ort.SessionOptions()
            opts.intra_op_num_threads = 4
            opts.inter_op_num_threads = 4
            opts.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
            opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
            self.ort_session = ort.InferenceSession(path, sess_options=opts)
            self.input_name = self.ort_session.get_inputs()[0].name
            self.onnx_model_loaded = True
            self.system_status = "READY_ONNX"
            return True
        except Exception as e:
            print(f"Error loading ONNX model: {e}")
            self.onnx_model_loaded = False
            self.system_status = "ERROR_ONNX"
            return False

    def set_weather(self, weather_condition: str):
        if weather_condition in ["Clear", "Fog", "Rain", "Smoke"]:
            self.weather = weather_condition
            return True
        return False

    def update_simulation(self, threshold: float = 0.50, tracking_sensitivity: float = 0.60) -> List[DetectedObject]:
        if self.mode == "Live AI Mode":
            if self.is_webcam_active:
                if time.time() - self.last_live_frame_time > 5.0:
                    self.mode = "Demo Mode"
                    self.is_webcam_active = False
                    self.active_tracks.clear()
                    self._initialize_simulation()
                else:
                    return self.latest_live_detections
            else:
                return self.latest_live_detections

        now = time.time()
        dt = now - self.last_update
        self.last_update = now

        self.fps = round(28.8 + random.random() * 2.4, 1)
        self.latency = round(11.0 + random.random() * 3.5, 1)

        if self.weather in ["Fog", "Smoke"]:
            self.latency += round(4.0 + random.random() * 2.0, 1)
            self.sensors["EO Camera"]["readings"]["optical_band"] = f"Visible Light (degraded by {self.weather})"
        else:
            self.sensors["EO Camera"]["readings"]["optical_band"] = "Visible Light"

        if "GPS (Simulated)" in self.sensors:
            self.sensors["GPS (Simulated)"]["readings"]["latitude"] += (random.random() - 0.5) * 0.00002
            self.sensors["GPS (Simulated)"]["readings"]["longitude"] += (random.random() - 0.5) * 0.00002
        if "IMU (Simulated)" in self.sensors:
            self.sensors["IMU (Simulated)"]["readings"]["roll"] += (random.random() - 0.5) * 0.15
            self.sensors["IMU (Simulated)"]["readings"]["pitch"] += (random.random() - 0.5) * 0.15
            self.sensors["IMU (Simulated)"]["readings"]["yaw"] = (self.sensors["IMU (Simulated)"]["readings"]["yaw"] + (random.random() - 0.5) * 0.25) % 360

        if len(self.active_tracks) < 6 and random.random() < 0.03:
            new_type = random.choice(VEHICLE_CLASSES[:-1])
            new_id = self.next_track_id
            self.next_track_id += 1
            x, y = 0.15 + random.random() * 0.7, 0.15 + random.random() * 0.7
            dx = (random.random() - 0.5) * 0.012
            dy = (random.random() - 0.5) * 0.012

            self.active_tracks[new_id] = {
                "id": new_id,
                "type": new_type,
                "x": x,
                "y": y,
                "dx": dx,
                "dy": dy,
                "speed": random.randint(25, 70),
                "heading": math.degrees(math.atan2(dx, -dy)) % 360,
                "distance": random.randint(400, 1800),
                "confidence": 0.75 + random.random() * 0.22,
                "first_seen": now,
                "last_seen": now,
                "status": "TRACKING",
                "width": 0.11 + random.random() * 0.04,
                "height": 0.08 + random.random() * 0.03,
                "missed_frames": 0,
                "occlusion_timer": 0.0
            }

        detections = []
        to_delete = []

        obstacle_x_min, obstacle_x_max = 0.45, 0.55
        obstacle_y_min, obstacle_y_max = 0.40, 0.55

        for tid, track in self.active_tracks.items():
            if "x" not in track:
                continue

            track["x"] += track["dx"] * (dt * 15.0)
            track["y"] += track["dy"] * (dt * 15.0)
            
            if track["x"] < 0.05 or track["x"] > 0.95:
                track["dx"] *= -1
                track["heading"] = (track["heading"] + 180) % 360
            if track["y"] < 0.05 or track["y"] > 0.95:
                track["dy"] *= -1
                track["heading"] = (track["heading"] + 180) % 360

            track["speed"] = max(5.0, min(100.0, track["speed"] + (random.random() - 0.5) * 4.0))
            track["distance"] = max(100.0, min(3000.0, track["distance"] + (random.random() - 0.5) * 20.0))
            track["heading"] = (track["heading"] + (random.random() - 0.5) * 5.0) % 360
            
            base_conf = 0.85 + (random.random() - 0.5) * 0.1
            if self.weather in ["Fog", "Smoke"]:
                base_conf -= 0.22
            elif self.weather == "Rain":
                base_conf -= 0.08
            track["confidence"] = max(0.15, min(0.99, base_conf))

            is_in_obstacle = (
                obstacle_x_min <= track["x"] <= obstacle_x_max and 
                obstacle_y_min <= track["y"] <= obstacle_y_max
            )

            current_status = "TRACKING"
            if is_in_obstacle:
                track["occlusion_timer"] += dt
                track["confidence"] = max(0.10, track["confidence"] - 0.40)
                current_status = "OCCLUDED"

            if track["x"] < -0.1 or track["x"] > 1.1 or track["y"] < -0.1 or track["y"] > 1.1:
                track["status"] = "LOST"
                track["missed_frames"] += 1
                if track["missed_frames"] > 80:
                    to_delete.append(tid)
                    continue
            else:
                if track["status"] == "LOST" and not is_in_obstacle:
                    track["status"] = "TRACKING"
                    track["missed_frames"] = 0

            if tracking_sensitivity > 0.8 and track["confidence"] < (tracking_sensitivity - 0.15):
                if current_status != "OCCLUDED":
                    current_status = "LOST"

            heading_diff = (track["heading"] - self.sensors["IMU (Simulated)"]["readings"]["yaw"]) % 360
            if heading_diff < 45 or heading_diff >= 315:
                orientation = "Frontal"
            elif 45 <= heading_diff < 135:
                orientation = "Side Profile (Right)"
            elif 135 <= heading_diff < 225:
                orientation = "Rear Profile"
            else:
                orientation = "Side Profile (Left)"

            half_w = track["width"] / 2.0
            half_h = track["height"] / 2.0
            bbox = [
                max(0.0, track["x"] - half_w),
                max(0.0, track["y"] - half_h),
                min(1.0, track["x"] + half_w),
                min(1.0, track["y"] + half_h)
            ]

            sensor_telemetry = {
                "laser_range": round(track["distance"], 1),
                "radar_cross_section": f"{round(4.0 + (14.0 if 'Tank' in track['type'] else 2.0) + random.random() * 2, 1)} m²",
                "thermal_index_c": round(80.0 + (45.0 if 'Tank' in track['type'] else 10.0) + random.random() * 8.0, 1)
            }

            explainability = EXPLAINABILITY_FEATURES.get(track["type"], ["Morphological signature match detected."])

            detections.append(DetectedObject(
                tracking_id=track["id"],
                vehicle_type=track["type"],
                confidence=round(track["confidence"], 2),
                bbox=bbox,
                orientation=orientation,
                heading=round(track["heading"], 1),
                speed=round(track["speed"], 1),
                distance=round(track["distance"], 1),
                tracking_duration=round(now - track["first_seen"], 1),
                last_seen=datetime.fromtimestamp(track["last_seen"]).strftime("%H:%M:%S"),
                status=current_status,
                explainability=explainability,
                sensor_telemetry=sensor_telemetry
            ))

        for tid in to_delete:
            if tid in self.active_tracks:
                del self.active_tracks[tid]

        if "Radar (Simulated)" in self.sensors:
            self.sensors["Radar (Simulated)"]["readings"]["targets_in_sweep"] = len([d for d in detections if d.status == "TRACKING"])

        return detections

    def perform_onnx_inference(self, img: np.ndarray, threshold: float = 0.25) -> List[Dict[str, Any]]:
        if not self.onnx_model_loaded:
            return []

        h_orig, w_orig = img.shape[:2]
        input_size = 640
        
        resized = cv2.resize(img, (input_size, input_size))
        input_data = resized.astype(np.float32) / 255.0
        input_data = np.transpose(input_data, (2, 0, 1))
        input_tensor = np.expand_dims(input_data, axis=0)

        outputs = self.ort_session.run(None, {self.input_name: input_tensor})
        predictions = np.squeeze(outputs[0])
        predictions = np.transpose(predictions)

        boxes = []
        confidences = []
        class_ids = []

        for pred in predictions:
            scores = pred[4:]
            class_id = np.argmax(scores)
            confidence = scores[class_id]

            if confidence > threshold:
                x_center, y_center, width, height = pred[0:4]
                x_min = x_center - (width / 2.0)
                y_min = y_center - (height / 2.0)
                
                boxes.append([float(x_min), float(y_min), float(width), float(height)])
                confidences.append(float(confidence))
                class_ids.append(int(class_id))

        indices = cv2.dnn.NMSBoxes(boxes, confidences, threshold, 0.45)
        
        detections = []
        coco_to_battlefield = {
            2: "Car",
            3: "Motorcycle",
            5: "Bus",
            7: "Truck",
            0: "Person",
            1: "Bicycle"
        }

        if len(indices) > 0:
            flat_indices = indices.flatten() if hasattr(indices, 'flatten') else [i[0] if isinstance(i, (list, tuple, np.ndarray)) else i for i in indices]
            for idx in flat_indices:
                box = boxes[idx]
                conf = confidences[idx]
                cid = class_ids[idx]

                v_type = coco_to_battlefield.get(cid, "Object")
                
                x_min_norm = max(0.0, box[0] / input_size)
                y_min_norm = max(0.0, box[1] / input_size)
                w_norm = min(1.0, box[2] / input_size)
                h_norm = min(1.0, box[3] / input_size)

                bbox = [
                    x_min_norm,
                    y_min_norm,
                    min(1.0, x_min_norm + w_norm),
                    min(1.0, y_min_norm + h_norm)
                ]

                dist = 120.0 + (1.0 - w_norm) * 900.0
                speed = 15.0 + random.random() * 40.0
                heading = random.randint(0, 359)
                orientation = "Frontal" if heading < 90 else "Side Profile"

                detections.append({
                    "raw_bbox": bbox,
                    "vehicle_type": v_type,
                    "confidence": round(conf, 2),
                    "distance": round(dist, 1),
                    "speed": round(speed, 1),
                    "heading": float(heading),
                    "orientation": orientation
                })

        return detections

    def run_roboflow_inference(self, img: np.ndarray) -> Optional[List[Dict[str, Any]]]:
        """Executes object detection via the Roboflow Web API."""
        if not self.roboflow_key or not self.roboflow_project:
            return None

        import urllib.request
        import json
        import base64

        print(f"[DEBUG BACKEND] Roboflow request: project={self.roboflow_project}, version={self.roboflow_version}")

        # Encode frame to base64 jpeg
        _, buffer = cv2.imencode('.jpg', img)
        b64_data = base64.b64encode(buffer).decode('utf-8')
        
        url = f"https://detect.roboflow.com/{self.roboflow_project}/{self.roboflow_version}?api_key={self.roboflow_key}"
        
        try:
            req = urllib.request.Request(
                url,
                data=b64_data.encode('utf-8'),
                headers={"Content-Type": "application/x-www-form-urlencoded"},
                method="POST"
            )
            with urllib.request.urlopen(req, timeout=6) as res:
                response = json.loads(res.read().decode('utf-8'))
                predictions = response.get("predictions", [])
                
                print(f"[DEBUG BACKEND] Roboflow response: received {len(predictions)} raw predictions.")

                if len(predictions) == 0:
                    print(f"Raw JSON response from Roboflow: {response}")

                img_w = response.get("image", {}).get("width", img.shape[1])
                img_h = response.get("image", {}).get("height", img.shape[0])
                
                raw_dets = []
                for p in predictions:
                    x_center = p["x"]
                    y_center = p["y"]
                    w = p["width"]
                    h = p["height"]
                    
                    x_min = max(0.0, (x_center - w/2.0) / img_w)
                    y_min = max(0.0, (y_center - h/2.0) / img_h)
                    x_max = min(1.0, (x_center + w/2.0) / img_w)
                    y_max = min(1.0, (y_center + h/2.0) / img_h)
                    
                    lbl = p["class"]
                    v_type = lbl
                    lbl_lower = lbl.lower()
                    if "tank" in lbl_lower or "mbt" in lbl_lower:
                        v_type = "Main Battle Tank"
                    elif "apc" in lbl_lower or "personnel carrier" in lbl_lower:
                        v_type = "Armored Personnel Carrier"
                    elif "ifv" in lbl_lower or "infantry fighting" in lbl_lower:
                        v_type = "Infantry Fighting Vehicle"
                    elif "artillery" in lbl_lower or "self propelled" in lbl_lower:
                        v_type = "Self Propelled Artillery"
                    elif "truck" in lbl_lower or "military truck" in lbl_lower:
                        v_type = "Military Truck"
                    elif "engineering" in lbl_lower:
                        v_type = "Engineering Vehicle"
                    elif "defense" in lbl_lower or "air defense" in lbl_lower:
                        v_type = "Air Defense Vehicle"
                    elif "recon" in lbl_lower or "reconnaissance" in lbl_lower:
                        v_type = "Recon Vehicle"
                    elif "humvee" in lbl_lower or "hmmwv" in lbl_lower:
                        v_type = "Humvee"
                            
                    dist = 120.0 + (1.0 - (w / img_w)) * 900.0
                    speed = 15.0 + random.random() * 40.0
                    heading = random.randint(0, 359)
                    
                    raw_dets.append({
                        "raw_bbox": [x_min, y_min, x_max, y_max],
                        "vehicle_type": v_type,
                        "confidence": float(p["confidence"]),
                        "distance": round(dist, 1),
                        "speed": round(speed, 1),
                        "heading": float(heading),
                        "orientation": "Frontal" if heading < 90 else "Side Profile"
                    })
                return raw_dets
        except Exception as e:
            print(f"[DEBUG BACKEND] Roboflow API error: {e}")
            return None

    def generate_gemini_analysis(self, img_bytes: bytes) -> str:
        """Sends electro-optical reconnaissance frames to Google Gemini for visual summary reports."""
        if not self.gemini_key:
            return "Gemini API key not configured."

        import base64
        import urllib.request
        import json

        print("[DEBUG BACKEND] Gemini request sent.")
        
        b64_data = base64.b64encode(img_bytes).decode('utf-8')
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={self.gemini_key}"
        
        payload = {
            "contents": [
                {
                    "parts": [
                        {
                            "text": (
                                "You are a military intelligence recon assistant. Analyze this electro-optical reconnaissance image. "
                                "Provide a detailed analysis with the following headings:\n"
                                "1. AI DETECTION SUMMARY\n"
                                "2. SCENE DESCRIPTION\n"
                                "3. DETECTION REPORT SUMMARY\n"
                                "4. EXPLAINABILITY ANALYSIS\n"
                                "Be concise, professional, and strictly observation-focused (do not mention vulnerabilities or weapon systems)."
                            )
                        },
                        {
                            "inlineData": {
                                "mimeType": "image/jpeg",
                                "data": b64_data
                            }
                        }
                    ]
                }
            ]
        }
        
        try:
            req = urllib.request.Request(
                url, 
                data=json.dumps(payload).encode('utf-8'),
                headers={"Content-Type": "application/json"},
                method="POST"
            )
            with urllib.request.urlopen(req, timeout=12) as res:
                response_data = json.loads(res.read().decode('utf-8'))
                text = response_data['candidates'][0]['content']['parts'][0]['text']
                print("[DEBUG BACKEND] Gemini response received.")
                return text
        except Exception as e:
            print(f"[DEBUG BACKEND] Gemini API error: {e}")
            return f"Gemini Analysis Failed: {e}"

    def track_live_detections(self, raw_dets: List[Dict[str, Any]]) -> List[DetectedObject]:
        now = time.time()
        matched_tracks = {}
        
        candidates = []
        for raw in raw_dets:
            candidates.append({
                "bbox": raw["raw_bbox"],
                "type": raw["vehicle_type"],
                "confidence": raw["confidence"],
                "distance": raw["distance"],
                "speed": raw["speed"],
                "heading": raw["heading"],
                "orientation": raw["orientation"],
                "matched": False
            })

        for tid, track in list(self.active_tracks.items()):
            if "x" in track:
                continue

            best_iou = 0.0
            best_cand_idx = -1
            
            for i, cand in enumerate(candidates):
                if cand["matched"]:
                    continue
                iou = calculate_iou(track["bbox"], cand["bbox"])
                if iou > best_iou:
                    best_iou = iou
                    best_cand_idx = i

            if best_iou > 0.25 and best_cand_idx != -1:
                cand = candidates[best_cand_idx]
                cand["matched"] = True
                
                track["bbox"] = cand["bbox"]
                track["confidence"] = cand["confidence"]
                track["distance"] = cand["distance"]
                track["speed"] = cand["speed"]
                track["heading"] = cand["heading"]
                track["orientation"] = cand["orientation"]
                track["last_seen"] = now
                track["status"] = "TRACKING"
                track["missed_frames"] = 0
                matched_tracks[tid] = track
            else:
                track["missed_frames"] += 1
                if track["missed_frames"] < 15:
                    track["status"] = "SEARCHING"
                    matched_tracks[tid] = track

        for cand in candidates:
            if not cand["matched"]:
                tid = self.next_track_id
                self.next_track_id += 1
                
                matched_tracks[tid] = {
                    "id": tid,
                    "type": cand["type"],
                    "bbox": cand["bbox"],
                    "confidence": cand["confidence"],
                    "distance": cand["distance"],
                    "speed": cand["speed"],
                    "heading": cand["heading"],
                    "orientation": cand["orientation"],
                    "first_seen": now,
                    "last_seen": now,
                    "status": "TRACKING",
                    "missed_frames": 0
                }

        self.active_tracks = matched_tracks
        
        results = []
        for tid, track in self.active_tracks.items():
            if "x" in track:
                continue

            explain = EXPLAINABILITY_FEATURES.get(track["type"], ["Visual profiles match hardware database templates."])
            sensor_readings = {
                "laser_range": round(track["distance"], 1),
                "radar_cross_section": "12.0 m²",
                "thermal_index_c": round(65.0 + random.random() * 10, 1)
            }

            results.append(DetectedObject(
                tracking_id=track["id"],
                vehicle_type=track["type"],
                confidence=round(track["confidence"], 2),
                bbox=track["bbox"],
                orientation=track["orientation"],
                heading=round(track["heading"], 1),
                speed=round(track["speed"], 1),
                distance=round(track["distance"], 1),
                tracking_duration=round(now - track["first_seen"], 1),
                last_seen=datetime.fromtimestamp(track["last_seen"]).strftime("%H:%M:%S"),
                status=track["status"],
                explainability=explain,
                sensor_telemetry=sensor_readings
            ))

        self.latest_live_detections = results
        self.last_live_frame_time = now
        self.mode = "Live AI Mode"
        
        if "Radar (Simulated)" in self.sensors:
            self.sensors["Radar (Simulated)"]["readings"]["targets_in_sweep"] = len([d for d in results if d.status == "TRACKING"])

        return results

    def get_system_performance(self) -> Dict[str, Any]:
        cpu_load = round(16.0 + math.sin(time.time() * 0.1) * 4.0 + random.random() * 1.5, 1)
        gpu_load = round(24.0 + math.cos(time.time() * 0.08) * 6.0 + random.random() * 2.0, 1)
        ram_usage = round(4.15 + math.sin(time.time() * 0.05) * 0.08, 2)
        
        active_targets = len([t for t in self.active_tracks.values() if t.get("status") == "TRACKING"])
        throughput = round(self.fps * max(1, active_targets), 1)

        active_detector = "Local Detector"
        if self.roboflow_key and self.roboflow_project:
            active_detector = "Roboflow API"

        return {
            "fps": self.fps,
            "latency_ms": self.latency,
            "cpu_usage_pct": cpu_load,
            "gpu_usage_pct": gpu_load,
            "ram_usage_gb": ram_usage,
            "system_health": "OPTIMAL" if cpu_load < 80 else "WARNING",
            "uptime_seconds": round(time.time() - self.start_time, 1),
            "active_model": "Generic COCO Model" if self.onnx_model_loaded else "No AI model loaded",
            "detection_throughput_items_sec": throughput,
            "system_mode": self.mode,
            "active_detector": active_detector,
            "explanation_engine": "Gemini 1.5 Flash" if self.gemini_key else "Local Explainer"
        }

    def detect(self, img: np.ndarray, threshold: float = 0.20) -> List[DetectedObject]:
        self.last_live_frame_time = time.time()
        self.mode = "Live AI Mode"

        # Check if Roboflow credentials exist
        use_roboflow = bool(self.roboflow_key and self.roboflow_project)
        
        raw_dets = None
        fell_back_to_local = False
        
        if use_roboflow:
            print("Detector selected:")
            print("Roboflow")
            print("Run inference")
            try:
                raw_dets = self.run_roboflow_inference(img)
                if raw_dets is None:
                    print("Roboflow unavailable")
                    fell_back_to_local = True
                    print("Detector selected:")
                    print("Local YOLO")
                    print("Run inference")
                    raw_dets = self.perform_onnx_inference(img, threshold)
                elif len(raw_dets) == 0:
                    print("Roboflow returned zero detections")
                    fell_back_to_local = True
                    print("Detector selected:")
                    print("Local YOLO")
                    print("Run inference")
                    raw_dets = self.perform_onnx_inference(img, threshold)
                else:
                    # Print Roboflow predictions
                    print("Roboflow predictions:")
                    for p in raw_dets:
                        print(f"Class: {p['vehicle_type']}")
                        print(f"Confidence: {p['confidence']}")
                        print(f"Bounding box: {p['raw_bbox']}")
            except Exception as e:
                print("Roboflow unavailable")
                fell_back_to_local = True
                print("Detector selected:")
                print("Local YOLO")
                print("Run inference")
                raw_dets = self.perform_onnx_inference(img, threshold)
        else:
            print("Detector selected:")
            print("Local YOLO")
            print("Run inference")
            raw_dets = self.perform_onnx_inference(img, threshold)

        # Track detections
        tracked_dets = self.track_live_detections(raw_dets)

        # Print number of detections
        print(f"Number of detections: {len(tracked_dets)}")

        # Print every detection details
        for det in tracked_dets:
            print(f"Class: {det.vehicle_type}")
            print(f"Confidence: {det.confidence}")
            print(f"Bounding Box: {det.bbox}")

        if len(tracked_dets) == 0:
            print(f"Confidence threshold: {threshold}")

        # Final active detector checkpoint print
        print("ACTIVE DETECTOR:")
        if use_roboflow and not fell_back_to_local:
            print("Roboflow")
        else:
            print("Local YOLO")

        return tracked_dets

    def process_file_detection(self, file_path: str, threshold: float = 0.20) -> Dict[str, Any]:
        img = cv2.imread(file_path)
        if img is None:
            return {
                "success": False,
                "error": "Could not decode file content as image.",
                "detections": []
            }
        return self.process_image(img, os.path.basename(file_path), threshold)

    def process_image(self, img: np.ndarray, filename: str, threshold: float = 0.20) -> Dict[str, Any]:
        # Reset simulated active tracks
        self.active_tracks.clear()
        self.is_webcam_active = False

        tracked_dets = self.detect(img, threshold)
        
        return {
            "success": True,
            "file_processed": filename,
            "detections": [d.dict() for d in tracked_dets],
            "performance": self.get_system_performance()
        }

# Global singleton
detector_engine = DetectionSystemState()
