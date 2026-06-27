import React, { useEffect, useState, useRef } from 'react';
import { useSystem } from '../context/SystemContext';
import { Camera, Upload, AlertTriangle, Shield, Cpu, Clock, Activity, Target, Brain } from 'lucide-react';
import { RadarSweep } from './RadarSweep';

export const HUDDashboard: React.FC = () => {
  const { 
    detections, 
    performance, 
    triggerDemoMode, 
    uploadMedia, 
    selectedTrackId, 
    setSelectedTrackId,
    webcamActive,
    setWebcamActive,
    addSystemEvent,
    sendWebcamFrame,
    isUploading,
    geminiAnalysis
  } = useSystem();

  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString());
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const streamRef = useRef<MediaStream | null>(null);

  // Handle webcam stream startup
  useEffect(() => {
    const startWebcam = async () => {
      if (webcamActive) {
        setImagePreviewUrl(null); // clear static uploads
        try {
          console.log("[DEBUG] Webcam Mode: Requesting camera MediaStream...");
          const stream = await navigator.mediaDevices.getUserMedia({ video: true });
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            console.log("[DEBUG] Webcam Mode: Camera acquisition successful. Stream linked.");
            addSystemEvent("SYSTEM", "Webcam Device Connected", "EO Feed linked to hardware index 0.");
          }
        } catch (e: any) {
          console.error("[DEBUG] Camera acquisition failed:", e);
          setWebcamActive(false);
          addSystemEvent("ALERT", "Webcam Link Failed", e.message || "Permission denied or camera busy.");
        }
      } else {
        if (streamRef.current) {
          console.log("[DEBUG] Webcam Mode: Stopping tracks...");
          streamRef.current.getTracks().forEach(t => t.stop());
          streamRef.current = null;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = null;
        }
      }
    };
    
    startWebcam();
    
    return () => {
      // Keep alive during re-renders, only cleanup if we actually unmount the component
    };
  }, [webcamActive]);

  // Cleanup stream tracks when the component is completely unmounted (e.g. page navigation)
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        console.log("[DEBUG] Webcam Mode: Unmounting HUD - stopping remaining stream tracks...");
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
    };
  }, []);

  // Frame capture loop for live AI webcam inference
  useEffect(() => {
    if (!webcamActive) return;

    let captureInterval: any = null;

    const captureFrame = () => {
      const video = videoRef.current;
      if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Draw directly unmirrored
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      canvas.toBlob((blob) => {
        if (blob) {
          sendWebcamFrame(blob);
        }
      }, 'image/jpeg', 0.80);
    };

    captureInterval = setInterval(captureFrame, 200);

    return () => {
      if (captureInterval) {
        clearInterval(captureInterval);
      }
    };
  }, [webcamActive, sendWebcamFrame]);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log("User selects image.");
    const file = e.target.files?.[0];
    if (!file) return;
    console.log("File name:", file.name);
    console.log("File size:", file.size);

    // Create a local URL to render inside the camera feed window
    const url = URL.createObjectURL(file);
    setImagePreviewUrl(url);
    setWebcamActive(false); // disable webcam

    uploadMedia(file, 'image');
  };

  const getSystemHealthColor = (health: string) => {
    switch (health) {
      case 'OPTIMAL': return 'text-tactical-green';
      case 'WARNING': return 'text-tactical-yellow';
      default: return 'text-tactical-red animate-pulse';
    }
  };

  const renderBoundingBoxes = () => {
    return detections.map((det) => {
      if (det.status === 'LOST') return null;

      const [xMin, yMin, xMax, yMax] = det.bbox;
      const widthPct = (xMax - xMin) * 100;
      const heightPct = (yMax - yMin) * 100;
      const leftPct = xMin * 100;
      const topPct = yMin * 100;

      const isSelected = det.tracking_id === selectedTrackId;
      const isCivilian = det.vehicle_type === 'Civilian Vehicle';
      const colorClass = isCivilian 
        ? 'border-tactical-yellow text-tactical-yellow' 
        : 'border-tactical-red text-tactical-red';
      const activeBorder = isSelected ? 'border-2 ring-2 ring-tactical-green' : 'border';

      return (
        <div
          key={det.tracking_id}
          onClick={(e) => {
            e.stopPropagation();
            setSelectedTrackId(det.tracking_id);
          }}
          className={`absolute cursor-pointer transition-all duration-150 ${activeBorder} ${colorClass}`}
          style={{
            left: `${leftPct}%`,
            top: `${topPct}%`,
            width: `${widthPct}%`,
            height: `${heightPct}%`,
            zIndex: isSelected ? 30 : 25
          }}
        >
          <div className="absolute -top-1 -left-1 w-1.5 h-1.5 border-t border-l border-white"></div>
          <div className="absolute -top-1 -right-1 w-1.5 h-1.5 border-t border-r border-white"></div>
          <div className="absolute -bottom-1 -left-1 w-1.5 h-1.5 border-b border-l border-white"></div>
          <div className="absolute -bottom-1 -right-1 w-1.5 h-1.5 border-b border-r border-white"></div>

          <div className="absolute -top-5 left-0 bg-black/90 px-1.5 py-0.5 rounded text-[8px] font-bold flex items-center space-x-1 border border-tactical-border/30 whitespace-nowrap">
            <span>ID:{det.tracking_id}</span>
            <span className="text-white">|</span>
            <span className="uppercase text-tactical-bright">{det.vehicle_type}</span>
            <span className="text-white">|</span>
            <span className="text-tactical-green">{(det.confidence * 100).toFixed(0)}%</span>
          </div>

          <div className="absolute -bottom-4 left-0 bg-black/80 px-1 py-0.2 rounded text-[7px] text-tactical-muted whitespace-nowrap">
            {det.orientation} ({Math.round(det.distance)}m)
          </div>
        </div>
      );
    });
  };

  return (
    <div className="w-full flex flex-col space-y-4 font-mono">
      {/* Header bar with System stats & live clock */}
      <div className="w-full glass-panel rounded-lg px-4 py-3 flex flex-wrap justify-between items-center border-tactical-bright/20 gap-4 text-xs">
        <div className="flex items-center space-x-3">
          <Shield className="text-tactical-green animate-pulse-slow" size={20} />
          <div>
            <h1 className="font-bold text-sm text-tactical-green tracking-widest glow-text-green">
              BATTLEFIELD COMMAND DASHBOARD
            </h1>
            <span className="text-[9px] text-tactical-muted">DECISION SUPPORT CONSOLE</span>
          </div>
        </div>

        {/* Diagnostic Grid */}
        <div className="flex space-x-4 lg:space-x-8 text-[10px]">
          <div className="flex items-center space-x-1.5">
            <Clock size={12} className="text-tactical-muted" />
            <span>UTC: <span className="text-white font-bold">{currentTime}</span></span>
          </div>
          <div className="flex items-center space-x-1.5">
            <Activity size={12} className="text-tactical-muted" />
            <span>FPS: <span className="text-tactical-green font-bold">{performance.fps || "30.0"}</span></span>
          </div>
          <div className="flex items-center space-x-1.5">
            <Cpu size={12} className="text-tactical-muted" />
            <span>LATENCY: <span className="text-tactical-green font-bold">{performance.latency_ms || "12.5"} ms</span></span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="text-tactical-muted font-bold">HEALTH:</span>
            <span className={`font-bold ${getSystemHealthColor(performance.system_health || "OPTIMAL")}`}>
              {performance.system_health || "OPTIMAL"}
            </span>
          </div>
        </div>
      </div>

      {/* Model status notice */}
      {performance.active_detector === 'Roboflow API' ? (
        <div className="bg-tactical-green/10 border border-tactical-green/30 text-tactical-green px-3 py-2 rounded flex items-center space-x-2 text-[10px] tracking-wider uppercase font-bold">
          <Activity size={14} className="text-tactical-green shrink-0 animate-pulse" />
          <span>ACTIVE DETECTOR: Roboflow Military Vehicle Model</span>
        </div>
      ) : performance.active_model === 'Generic COCO Model' ? (
        <div className="bg-tactical-yellow/15 border border-tactical-yellow/40 text-tactical-yellow px-3 py-2 rounded flex items-center space-x-2 text-[10px] tracking-wider uppercase font-bold animate-pulse-slow">
          <AlertTriangle size={14} className="text-tactical-yellow shrink-0" />
          <span>Generic detector active. Military classification unavailable.</span>
        </div>
      ) : null}

      {/* Main HUD: Video Feed (70%) + Radar sweep (30%) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        {/* Left/Center: Video Feed display */}
        <div className="lg:col-span-2 glass-panel rounded-lg p-4 border-tactical-bright/20 flex flex-col space-y-3">
          <div className="flex justify-between items-center border-b border-tactical-bright/20 pb-2">
            <div className="flex items-center space-x-1.5 text-tactical-bright">
              <Camera size={14} />
              <span className="font-bold text-[10px] tracking-wider">ELECTRO-OPTICAL TACTICAL FEED</span>
            </div>
            <div className="flex space-x-2">
              <button 
                onClick={() => setWebcamActive(!webcamActive)}
                className={`px-2.5 py-1 border rounded text-[9px] font-bold uppercase transition-all ${
                  webcamActive 
                    ? 'bg-tactical-green/10 border-tactical-green text-tactical-green' 
                    : 'border-tactical-border/20 text-tactical-muted hover:border-tactical-bright hover:text-white'
                }`}
              >
                WEBCAM INPUT
              </button>
              <label 
                onClick={() => console.log("Upload button clicked")}
                className="px-2.5 py-1 border border-tactical-border/20 text-tactical-muted hover:border-tactical-bright hover:text-white rounded text-[9px] font-bold uppercase transition-all flex items-center space-x-1 cursor-pointer"
              >
                <Upload size={10} />
                <span>UPLOAD PAYLOAD</span>
                <input 
                  type="file" 
                  onChange={handleUpload} 
                  accept="image/jpeg,image/jpg,image/png,image/webp,image/bmp" 
                  className="hidden" 
                />
              </label>
            </div>
          </div>

          {/* Interactive Bounding box video feed */}
          <div className="relative w-full h-[360px] bg-[#020504] border border-tactical-border/10 rounded overflow-hidden flex items-center justify-center scanline-overlay">
            
            {/* Background elements */}
            {isUploading ? (
              <div className="w-full h-full relative flex flex-col items-center justify-center bg-[#020504]/90 z-20 space-y-3">
                <div className="w-10 h-10 border-2 border-tactical-green border-t-transparent rounded-full animate-spin"></div>
                <div className="text-center space-y-1 text-tactical-bright">
                  <p className="text-[10px] tracking-widest uppercase font-bold animate-pulse">INGESTING RECON PAYLOAD...</p>
                  <p className="text-[8px] text-tactical-muted uppercase">YOLO NEURAL NET ACTIVE • RESOLVING SENSOR MATRIX</p>
                </div>
              </div>
            ) : webcamActive ? (
              <div className="relative max-h-[360px] flex items-center justify-center">
                <video 
                  ref={videoRef} 
                  autoPlay 
                  playsInline 
                  className="max-h-[360px] w-auto h-auto block"
                />
                {/* Overlay bounds matching video size */}
                <div className="absolute inset-0 pointer-events-none">
                  {renderBoundingBoxes()}
                </div>
              </div>
            ) : imagePreviewUrl ? (
              <div className="relative max-h-[360px] flex items-center justify-center">
                <img 
                  src={imagePreviewUrl} 
                  alt="Static Tactical Capture" 
                  className="max-h-[360px] w-auto h-auto block"
                />
                {/* Overlay bounds matching image size */}
                <div className="absolute inset-0 pointer-events-none">
                  {renderBoundingBoxes()}
                </div>
              </div>
            ) : (
              // Simulated Vector Scope
              <div className="w-full h-full relative flex items-center justify-center tactical-grid">
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-48 h-48 border border-tactical-bright/10 rounded-full animate-ping"></div>
                <div className="text-center space-y-2 text-tactical-muted z-10">
                  <Target size={44} className="mx-auto text-tactical-bright/35 animate-spin-slow" />
                  <p className="text-[10px] tracking-widest uppercase">SCANNING TARGET COORDINATES</p>
                  <span className="text-[8px] text-tactical-muted/60">ACTIVATE DEMO MODE OR WEBCAM INPUT TO STREAM TARGET VECTOR DATA</span>
                </div>
                {/* Overlay bounds matching full grid container */}
                <div className="absolute inset-0 pointer-events-none">
                  {renderBoundingBoxes()}
                </div>
              </div>
            )}

            {/* Tactical grid graphic details (HUD Aesthetics) */}
            <div className="absolute inset-0 border-[8px] border-transparent pointer-events-none">
              <div className="absolute top-4 left-4 w-4 h-4 border-t-2 border-l-2 border-tactical-green"></div>
              <div className="absolute top-4 right-4 w-4 h-4 border-t-2 border-r-2 border-tactical-green"></div>
              <div className="absolute bottom-4 left-4 w-4 h-4 border-b-2 border-l-2 border-tactical-green"></div>
              <div className="absolute bottom-4 right-4 w-4 h-4 border-b-2 border-r-2 border-tactical-green"></div>
            </div>
          </div>

          {/* Trigger Demo controls */}
          <div className="flex justify-between items-center text-[10px]">
            <span className="text-tactical-muted">SECTOR: COYOTE ROADWAY</span>
            <button 
              onClick={triggerDemoMode}
              className="px-3 py-1.5 border border-tactical-bright bg-tactical-bright/10 text-tactical-green rounded uppercase font-bold hover:bg-tactical-bright/25 transition-all"
            >
              RUN DEMO SIMULATOR
            </button>
          </div>

          {/* Gemini AI Analysis Panel */}
          {geminiAnalysis && (
            <div className="glass-panel border-tactical-bright/30 rounded p-4 bg-[#010302] space-y-3 text-xs mt-3 animate-fade-in">
              <div className="flex items-center space-x-2 border-b border-tactical-bright/20 pb-2 text-tactical-bright font-bold uppercase text-[10px] tracking-wider">
                <Brain size={14} className="text-tactical-green animate-pulse-slow" />
                <span>Multimodal AI Intelligence Report</span>
              </div>
              <div className="text-[10px] text-slate-300 leading-relaxed whitespace-pre-wrap font-mono uppercase bg-black/60 p-3 border border-tactical-border/10 rounded max-h-[220px] overflow-y-auto select-text scrollbar-thin">
                {geminiAnalysis}
              </div>
            </div>
          )}
        </div>

        {/* Right: Integrated Radar Sweep widget */}
        <div className="glass-panel rounded-lg p-4 border-tactical-bright/20 flex flex-col justify-between">
          <div className="flex items-center space-x-1.5 border-b border-tactical-bright/20 pb-2 mb-2 text-tactical-bright">
            <Target size={14} className="animate-spin-slow" />
            <span className="font-bold text-[10px] tracking-wider uppercase">Active Radar Sweep Matrix</span>
          </div>
          <div className="flex-1 flex items-center justify-center">
            <RadarSweep />
          </div>
          <div className="text-[8px] text-tactical-muted text-center mt-2 border-t border-tactical-border/15 pt-2">
            SCAN SWEEP TARGET TRACKING ACTIVE
          </div>
        </div>

      </div>
    </div>
  );
};
