import React, { useEffect, useState } from 'react';
import { useSystem } from '../context/SystemContext';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { Cpu, Zap, Activity, HardDrive } from 'lucide-react';

export const AIPerformance: React.FC = () => {
  const { performance, sensors } = useSystem();
  const [latencyHistory, setLatencyHistory] = useState<any[]>([]);

  useEffect(() => {
    setLatencyHistory(prev => {
      const entry = {
        time: new Date().toLocaleTimeString().substring(3, 8),
        latency: performance.latency_ms || 12,
        throughput: performance.detection_throughput_items_sec || 60
      };
      const updated = [...prev, entry];
      return updated.slice(-15); // keep 15 points
    });
  }, [performance]);

  return (
    <div className="w-full space-y-4 font-mono text-xs">
      {/* Overview stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Stat 1: Inference Latency */}
        <div className="glass-panel p-4 rounded-lg border-tactical-bright/20 flex flex-col justify-between">
          <div className="flex justify-between items-center text-tactical-bright mb-2">
            <span className="font-bold">INFERENCE LATENCY</span>
            <Zap size={14} className="animate-pulse" />
          </div>
          <span className="text-2xl font-bold text-white glow-text-green">
            {performance.latency_ms?.toFixed(1) || "12.5"} <span className="text-xs text-tactical-muted">MS</span>
          </span>
          <div className="w-full bg-tactical-dark border border-tactical-border/20 h-1.5 rounded mt-3">
            <div 
              className="bg-tactical-green h-full rounded" 
              style={{ width: `${Math.min(100, ((performance.latency_ms || 12.5) / 50) * 100)}%` }}
            ></div>
          </div>
        </div>

        {/* Stat 2: Frame Rate */}
        <div className="glass-panel p-4 rounded-lg border-tactical-bright/20 flex flex-col justify-between">
          <div className="flex justify-between items-center text-tactical-bright mb-2">
            <span className="font-bold">FRAME RATE</span>
            <Activity size={14} />
          </div>
          <span className="text-2xl font-bold text-white">
            {performance.fps?.toFixed(1) || "30.0"} <span className="text-xs text-tactical-muted">FPS</span>
          </span>
          <div className="w-full bg-tactical-dark border border-tactical-border/20 h-1.5 rounded mt-3">
            <div 
              className="bg-tactical-bright h-full rounded" 
              style={{ width: `${((performance.fps || 30.0) / 60) * 100}%` }}
            ></div>
          </div>
        </div>

        {/* Stat 3: Throughput */}
        <div className="glass-panel p-4 rounded-lg border-tactical-bright/20 flex flex-col justify-between">
          <div className="flex justify-between items-center text-tactical-bright mb-2">
            <span className="font-bold">DETECTION THROUGHPUT</span>
            <Cpu size={14} />
          </div>
          <span className="text-2xl font-bold text-white">
            {performance.detection_throughput_items_sec || "60.0"}{" "}
            <span className="text-xs text-tactical-muted">ITEMS/S</span>
          </span>
          <div className="w-full bg-tactical-dark border border-tactical-border/20 h-1.5 rounded mt-3">
            <div 
              className="bg-tactical-blue h-full rounded" 
              style={{ width: `${Math.min(100, ((performance.detection_throughput_items_sec || 60) / 200) * 100)}%` }}
            ></div>
          </div>
        </div>

        {/* Stat 4: Memory footprint */}
        <div className="glass-panel p-4 rounded-lg border-tactical-bright/20 flex flex-col justify-between">
          <div className="flex justify-between items-center text-tactical-bright mb-2">
            <span className="font-bold">RAM ALLOCATION</span>
            <HardDrive size={14} />
          </div>
          <span className="text-2xl font-bold text-white">
            {performance.ram_usage_gb?.toFixed(2) || "4.15"} <span className="text-xs text-tactical-muted">GB</span>
          </span>
          <div className="w-full bg-tactical-dark border border-tactical-border/20 h-1.5 rounded mt-3">
            <div 
              className="bg-tactical-yellow h-full rounded" 
              style={{ width: `${((performance.ram_usage_gb || 4.15) / 16) * 100}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Main Details grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        {/* Latency History Chart */}
        <div className="lg:col-span-2 glass-panel p-4 rounded-lg border-tactical-bright/20 flex flex-col space-y-3 h-[300px]">
          <span className="font-bold text-tactical-bright text-[10px] uppercase">AI INFERENCE & THROUGHPUT HISTORY</span>
          <div className="flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={latencyHistory}>
                <XAxis dataKey="time" stroke="rgba(16, 185, 129, 0.4)" fontSize={8} tickLine={false} />
                <YAxis stroke="rgba(16, 185, 129, 0.4)" fontSize={8} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#050a08', border: '1px solid rgba(0, 255, 102, 0.3)' }} />
                <Area type="monotone" dataKey="latency" stroke="#00ff66" fill="rgba(0, 255, 102, 0.05)" name="Latency (ms)" />
                <Area type="monotone" dataKey="throughput" stroke="#00ccff" fill="rgba(0, 204, 255, 0.05)" name="Throughput (items/s)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Model Spec board */}
        <div className="glass-panel p-4 rounded-lg border-tactical-bright/20 flex flex-col space-y-4">
          <span className="font-bold text-tactical-bright text-[10px] uppercase border-b border-tactical-border/15 pb-1">
            NEURAL NETWORK SPECIFICATIONS
          </span>
          <div className="space-y-3">
            <div>
              <span className="text-tactical-muted block">ACTIVE VISION ARCHITECTURE</span>
              <span className="text-white font-bold">{performance.active_model || "YOLOv8n-Tactical-ONNX"}</span>
            </div>
            <div>
              <span className="text-tactical-muted block">INPUT DIMENSION</span>
              <span className="text-white font-bold">640x640 px (Normalized)</span>
            </div>
            <div>
              <span className="text-tactical-muted block">INFERENCE DEVICE</span>
              <span className="text-tactical-yellow font-bold uppercase">CPU RUNTIME ENGINE (Simulated GPU backup)</span>
            </div>
            <div>
              <span className="text-tactical-muted block">ACTIVE TELESENSORS</span>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {Object.keys(sensors).map(s => (
                  <span key={s} className="bg-tactical-bright/10 border border-tactical-bright/20 text-white text-[9px] px-2 py-0.5 rounded">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
