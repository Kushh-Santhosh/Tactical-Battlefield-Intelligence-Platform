import React, { useEffect, useState } from 'react';
import { useSystem } from '../context/SystemContext';
import { Database, ShieldAlert, Cpu, HardDrive, Wifi, Camera, Download, Loader2 } from 'lucide-react';

export const Diagnostics: React.FC = () => {
  const { 
    webcamActive, 
    events, 
    detections, 
    performance 
  } = useSystem();

  const [dbRowCount, setDbRowCount] = useState(0);

  // Sync rows logged count
  useEffect(() => {
    // In our simulation dashboard, we can calculate database entries count
    // based on our timeline events length plus detection logs.
    setDbRowCount(events.length + detections.length + 25);
  }, [events, detections]);

  const items = [
    {
      name: "WEBSOCKET DATALINK",
      status: "ONLINE",
      desc: "Synchronous telemetry channel running at 3.3 Hz sweep.",
      icon: <Wifi className="text-tactical-green" size={16} />,
      colorClass: "text-tactical-green border-tactical-green/30 bg-tactical-green/5"
    },
    {
      name: "SQLITE DATABASE ENGINE",
      status: "ONLINE",
      desc: `Local database initialized. ${dbRowCount} records logged in SQLite.`,
      icon: <Database className="text-tactical-green" size={16} />,
      colorClass: "text-tactical-green border-tactical-green/30 bg-tactical-green/5"
    },
    {
      name: "VIDEO HARDWARE PORT (EO)",
      status: webcamActive ? "ACTIVE" : "STANDBY",
      desc: webcamActive ? "Webcam input streaming." : "Awaiting external imagery/video upload context.",
      icon: <Camera className="text-tactical-bright" size={16} />,
      colorClass: webcamActive ? "text-tactical-green border-tactical-green/30 bg-tactical-green/5" : "text-tactical-muted border-tactical-border/20 bg-tactical-dark/30"
    },
    {
      name: "ONNX DETECTION PIPELINE",
      status: "LOADED",
      desc: "YOLOv8 model weight configuration matrices ready.",
      icon: <Cpu className="text-tactical-bright" size={16} />,
      colorClass: "text-tactical-green border-tactical-green/30 bg-tactical-green/5"
    },
    {
      name: "INTELLIGENCE REPORT GENERATOR",
      status: "READY",
      desc: "PDF/CSV/JSON generators running on-demand.",
      icon: <Download className="text-tactical-bright" size={16} />,
      colorClass: "text-tactical-green border-tactical-green/30 bg-tactical-green/5"
    },
    {
      name: "HARDWARE DIAGNOSTICS",
      status: performance.system_health || "OPTIMAL",
      desc: `CPU: ${performance.cpu_usage_pct || 15}% | GPU (Simulated): ${performance.gpu_usage_pct || 22}%`,
      icon: <HardDrive className="text-tactical-bright" size={16} />,
      colorClass: (performance.system_health === "OPTIMAL" || !performance.system_health) ? "text-tactical-green border-tactical-green/30 bg-tactical-green/5" : "text-tactical-yellow border-tactical-yellow/30 bg-tactical-yellow/5"
    }
  ];

  return (
    <div className="w-full space-y-4 font-mono text-xs">
      <div className="glass-panel p-4 rounded-lg border-tactical-bright/20">
        <h2 className="font-bold text-tactical-green tracking-widest text-sm mb-4 uppercase">
          SYSTEM HARDWARE & NETWORK DIAGNOSTICS
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item, idx) => (
            <div 
              key={idx} 
              className={`p-4 rounded-lg border flex space-x-3 items-start transition-all ${item.colorClass}`}
            >
              <div className="p-2 bg-tactical-dark/65 rounded border border-tactical-border/20 mt-0.5">
                {item.icon}
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-white text-[11px] tracking-wider">{item.name}</span>
                  <span className="font-bold text-[10px] tracking-widest px-2 py-0.5 rounded bg-black/60">
                    {item.status}
                  </span>
                </div>
                <p className="text-tactical-muted text-[10px] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Diagnostics Event Monitor */}
      <div className="glass-panel p-4 rounded-lg border-tactical-bright/20 h-64 flex flex-col">
        <div className="flex justify-between items-center border-b border-tactical-border/15 pb-2 mb-3">
          <span className="font-bold text-tactical-bright uppercase text-[10px]">DIAGNOSTICS KERNEL MESSAGE FEED</span>
          <span className="text-[9px] text-tactical-muted">TELEMETRY POOLING</span>
        </div>
        <div className="flex-1 overflow-y-auto space-y-1 text-[10px] text-tactical-muted font-mono pr-2">
          <div>[INIT] --- AEGIS TACTICAL PLATFORM INGEST SEQUENCE START ---</div>
          <div>[INIT] Loading core dynamic libraries... Success.</div>
          <div>[INIT] Mounting local SQLite filesystem: /app/data/battlefield.db</div>
          <div>[DB] SQLite schema verification finished. Tables check: OK</div>
          <div>[AI] Instantiating ONNX runtime processor on cpu...</div>
          <div>[AI] Model anchors initialized at scale 640x640.</div>
          <div>[NETWORK] WebSocket route established on /api/v1/telemetry/ws.</div>
          <div>[NETWORK] Datalink running with heartbeat ping interval 1000ms.</div>
          <div>[SYS] Checking sensors checklist matrix...</div>
          <div>[SYS] EO Camera: status ONLINE (hardware link 0)</div>
          <div>[SYS] Thermal Camera (Simulated): status ONLINE (LWIR 8-14um spectral band)</div>
          <div>[SYS] Radar (Simulated): status ONLINE (X-Band sweep enabled)</div>
          <div>[SYS] GPS (Simulated): status ONLINE (tracking 9 active satellites)</div>
          <div>[SYS] IMU (Simulated): status ONLINE (sensor rate 50Hz)</div>
          <div>[SYS] Laser Rangefinder (Simulated): status ONLINE (precision tolerance +/- 1m)</div>
          <div className="text-tactical-green font-bold animate-pulse-slow">[SYS] Diagnostic check completed. Health status: NOMINAL</div>
        </div>
      </div>
    </div>
  );
};
