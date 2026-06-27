import React, { useEffect, useState } from 'react';
import { useSystem } from '../context/SystemContext';
import { Terminal, Shield, Cpu, Zap, Wifi } from 'lucide-react';

export const StartupSequence: React.FC = () => {
  const { setIsInitialized, triggerDemoMode } = useSystem();
  const [logs, setLogs] = useState<string[]>([]);
  const [progress, setProgress] = useState(0);
  const [bootPhase, setBootPhase] = useState(0);

  const bootLogs = [
    { text: "CRITICAL COMPONENT SYNC SYSTEM [INIT]", icon: <Shield size={16} className="text-tactical-bright" /> },
    { text: "Initializing AI Processing Engine...", icon: <Cpu size={16} className="text-tactical-bright" /> },
    { text: "Loading YOLO ONNX Network Architecture...", icon: <Terminal size={16} className="text-tactical-bright" /> },
    { text: "Configuring Simulated Sensor Array (GPS, IMU, LRF, Radar)...", icon: <Wifi size={16} className="text-tactical-bright" /> },
    { text: "Calibrating Thermal LWIR Band Matrix...", icon: <Zap size={16} className="text-tactical-bright" /> },
    { text: "Connecting Live Electro-Optical Video Source...", icon: <Terminal size={16} className="text-tactical-bright" /> },
    { text: "Starting SORT Multi-Target Tracking Thread...", icon: <Cpu size={16} className="text-tactical-bright" /> },
    { text: "SYSTEM ACTIVE: STATUS SECURE [AESTHETICS NOMINAL]", icon: <Shield size={16} className="text-tactical-green" /> }
  ];

  useEffect(() => {
    // Add logs one by one
    if (bootPhase < bootLogs.length) {
      const logTimer = setTimeout(() => {
        setLogs(prev => [...prev, bootLogs[bootPhase].text]);
        setBootPhase(prev => prev + 1);
        setProgress(Math.round(((bootPhase + 1) / bootLogs.length) * 100));
      }, 500 + Math.random() * 400);
      return () => clearTimeout(logTimer);
    } else {
      // Finished boot sequence
      const endTimer = setTimeout(() => {
        setIsInitialized(true);
        // Automatically initialize demo logs on boot
        triggerDemoMode();
      }, 1000);
      return () => clearTimeout(endTimer);
    }
  }, [bootPhase]);

  return (
    <div className="fixed inset-0 bg-[#030806] z-50 flex flex-col items-center justify-center font-mono scanline-overlay scanline select-none p-6">
      {/* Target Crosshairs in corner */}
      <div className="absolute top-8 left-8 w-12 h-12 border-t-2 border-l-2 border-tactical-green opacity-40"></div>
      <div className="absolute top-8 right-8 w-12 h-12 border-t-2 border-r-2 border-tactical-green opacity-40"></div>
      <div className="absolute bottom-8 left-8 w-12 h-12 border-b-2 border-l-2 border-tactical-green opacity-40"></div>
      <div className="absolute bottom-8 right-8 w-12 h-12 border-b-2 border-r-2 border-tactical-green opacity-40"></div>

      <div className="w-full max-w-xl glass-panel p-8 rounded-lg flex flex-col space-y-6 border-tactical-bright/30">
        {/* Banner */}
        <div className="flex items-center space-x-3 border-b border-tactical-bright/20 pb-4">
          <Shield className="text-tactical-green animate-pulse-slow" size={32} />
          <div>
            <h1 className="text-lg font-bold tracking-widest text-tactical-green glow-text-green">
              AEGIS VEHICLE RECOGNITION
            </h1>
            <p className="text-[10px] text-tactical-muted">DECISION SUPPORT SYSTEM v2.0</p>
          </div>
        </div>

        {/* Loading Terminal logs */}
        <div className="h-60 overflow-y-auto flex flex-col space-y-2 text-xs text-tactical-bright pr-2 select-text">
          {logs.map((log, index) => (
            <div key={index} className="flex items-start space-x-2 animate-pulse-slow">
              <span className="text-tactical-muted">[{new Date().toLocaleTimeString()}]</span>
              <span className="text-tactical-green">{">"}</span>
              <p className="flex-1 leading-relaxed">{log}</p>
            </div>
          ))}
          {bootPhase < bootLogs.length && (
            <div className="flex items-center space-x-2 text-tactical-muted animate-pulse">
              <span>{">"}</span>
              <span className="w-2 h-4 bg-tactical-green"></span>
            </div>
          )}
        </div>

        {/* Progress bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-tactical-muted">LOADING CORRELATION MATRIX</span>
            <span className="text-tactical-green font-bold">{progress}%</span>
          </div>
          <div className="w-full bg-tactical-dark border border-tactical-bright/20 h-4 rounded p-[2px]">
            <div 
              className="bg-gradient-to-r from-tactical-bright to-tactical-green h-full rounded transition-all duration-300 shadow-[0_0_10px_rgba(0,255,102,0.4)]"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>
      </div>
    </div>
  );
};
