import React, { useEffect, useState } from 'react';
import { useSystem } from '../context/SystemContext';
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, ResponsiveContainer, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { BarChart3, PieChart as PieIcon, Activity, HardDrive } from 'lucide-react';

export const AnalyticsDashboard: React.FC = () => {
  const { performance, detections } = useSystem();
  
  // Track historic CPU/GPU loads in state for line chart (up to 15 points)
  const [resourceHistory, setResourceHistory] = useState<any[]>([]);

  useEffect(() => {
    setResourceHistory(prev => {
      const entry = {
        time: new Date().toLocaleTimeString().substring(3, 8), // MM:SS
        cpu: performance.cpu_usage_pct || 15,
        gpu: performance.gpu_usage_pct || 22,
        fps: performance.fps || 30
      };
      const updated = [...prev, entry];
      if (updated.length > 12) {
        return updated.slice(updated.length - 12);
      }
      return updated;
    });
  }, [performance]);

  // Aggregate current active detections distribution
  const vehicleCounts = detections.reduce((acc, det) => {
    if (det.status === 'TRACKING') {
      acc[det.vehicle_type] = (acc[det.vehicle_type] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, number>);

  const pieData = Object.entries(vehicleCounts).map(([name, value]) => ({
    name,
    value
  }));

  const COLORS = ['#00ff66', '#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#6b7280'];

  // Default fallback if no tracks active
  const displayPieData = pieData.length > 0 ? pieData : [
    { name: "Main Battle Tank", value: 2 },
    { name: "Infantry Fighting Vehicle", value: 1 },
    { name: "Military Truck", value: 2 },
  ];

  return (
    <div className="w-full glass-panel rounded-lg p-4 border-tactical-bright/20 flex flex-col font-mono text-xs space-y-4">
      {/* Title */}
      <div className="flex items-center justify-between border-b border-tactical-bright/20 pb-2">
        <div className="flex items-center space-x-2 text-tactical-green">
          <BarChart3 size={16} />
          <h2 className="font-bold tracking-widest uppercase">Analytics & Resource Diagnostics</h2>
        </div>
        <div className="text-[10px] text-tactical-muted">TELEMETRY FRAME COMPILATION</div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: CPU/GPU Performance monitor */}
        <div className="bg-tactical-dark/30 border border-tactical-border/15 rounded p-3 flex flex-col space-y-2 h-[220px]">
          <div className="flex items-center space-x-1 text-tactical-bright font-bold">
            <Activity size={12} />
            <span>SYSTEM HARDWARE LOADS (CPU/GPU)</span>
          </div>
          
          <div className="flex-1 min-h-[140px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={resourceHistory}>
                <defs>
                  <linearGradient id="colorCpu" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorGpu" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="time" stroke="rgba(16, 185, 129, 0.4)" fontSize={8} tickLine={false} />
                <YAxis stroke="rgba(16, 185, 129, 0.4)" fontSize={8} tickLine={false} domain={[0, 100]} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(5, 10, 8, 0.95)', border: '1px solid rgba(0, 255, 102, 0.3)' }}
                  labelClassName="text-tactical-bright text-[10px]"
                />
                <Area type="monotone" dataKey="cpu" stroke="#10b981" fillOpacity={1} fill="url(#colorCpu)" name="CPU Load %" />
                <Area type="monotone" dataKey="gpu" stroke="#3b82f6" fillOpacity={1} fill="url(#colorGpu)" name="GPU Load %" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Target Classification distribution */}
        <div className="bg-tactical-dark/30 border border-tactical-border/15 rounded p-3 flex flex-col space-y-2 h-[220px]">
          <div className="flex items-center space-x-1 text-tactical-bright font-bold">
            <PieIcon size={12} />
            <span>CLASSIFIED VEHICLE DISTRIBUTION</span>
          </div>

          <div className="flex-1 flex items-center justify-between min-h-[140px]">
            <div className="w-[50%] h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={displayPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={30}
                    outerRadius={55}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {displayPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'rgba(5, 10, 8, 0.95)', border: '1px solid rgba(0, 255, 102, 0.3)', fontSize: '8px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Custom legends side */}
            <div className="w-[50%] overflow-y-auto max-h-[150px] space-y-1.5 pr-2">
              {displayPieData.map((entry, idx) => (
                <div key={idx} className="flex items-center justify-between text-[10px]">
                  <div className="flex items-center space-x-1.5 truncate">
                    <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></span>
                    <span className="text-white truncate max-w-[90px]">{entry.name}</span>
                  </div>
                  <span className="text-tactical-green font-bold ml-1">x{entry.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
