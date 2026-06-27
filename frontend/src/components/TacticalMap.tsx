import React, { useState, useEffect } from 'react';
import { useSystem, DetectedObject } from '../context/SystemContext';
import { Target, Shield, Compass, Navigation } from 'lucide-react';

interface TrailPoint {
  x: number;
  y: number;
}

export const TacticalMap: React.FC = () => {
  const { detections, sensors } = useSystem();
  
  // Keep track of movement trails for active tracking IDs
  const [trails, setTrails] = useState<Record<number, TrailPoint[]>>({});

  useEffect(() => {
    setTrails(prev => {
      const updated = { ...prev };
      
      detections.forEach(det => {
        if (det.status !== 'TRACKING') return;

        // Bbox center represents visual coordinate
        const x = (det.bbox[0] + det.bbox[2]) / 2;
        const y = (det.bbox[1] + det.bbox[3]) / 2;
        
        const pt = { x, y };
        
        if (!updated[det.tracking_id]) {
          updated[det.tracking_id] = [pt];
        } else {
          const currentTrail = updated[det.tracking_id];
          const lastPt = currentTrail[currentTrail.length - 1];
          
          // Append only if it moved significantly
          const dist = Math.sqrt(Math.pow(lastPt.x - pt.x, 2) + Math.pow(lastPt.y - pt.y, 2));
          if (dist > 0.01) {
            updated[det.tracking_id] = [...currentTrail, pt].slice(-8); // Limit to last 8 points
          }
        }
      });
      
      // Clean up old trails
      const activeIds = detections.map(d => d.tracking_id);
      Object.keys(updated).forEach(idKey => {
        const id = parseInt(idKey);
        if (!activeIds.includes(id)) {
          delete updated[id];
        }
      });

      return updated;
    });
  }, [detections]);

  // Simulated static map overlays
  const friendlies = [
    { name: "Alpha Squad", x: 0.15, y: 0.35, icon: <Shield size={10} className="text-tactical-blue" /> },
    { name: "CP Echo", x: 0.5, y: 0.9, icon: <Compass size={10} className="text-tactical-blue" /> }
  ];

  return (
    <div className="w-full h-full min-h-[300px] flex flex-col relative select-none glass-panel rounded-lg overflow-hidden border-tactical-bright/20">
      {/* HUD Header */}
      <div className="flex justify-between items-center bg-tactical-dark/95 border-b border-tactical-bright/20 px-4 py-2 font-mono text-xs">
        <div className="flex items-center space-x-2 text-tactical-bright">
          <Navigation size={12} className="animate-pulse" />
          <span>BATTLEFIELD COORDINATE MATRIX [GRID SECTOR B-4]</span>
        </div>
        <div className="text-[10px] text-tactical-muted">
          LAT: {sensors.GPS?.readings?.latitude?.toFixed(5) || "34.05220"} | 
          LON: {sensors.GPS?.readings?.longitude?.toFixed(5) || "-118.24370"}
        </div>
      </div>

      {/* SVG Map Canvas */}
      <div className="flex-1 bg-[#020504] relative tactical-grid">
        <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
          {/* Coordinates grid lines */}
          <line x1="10%" y1="0" x2="10%" y2="100%" stroke="rgba(16, 185, 129, 0.05)" />
          <line x1="30%" y1="0" x2="30%" y2="100%" stroke="rgba(16, 185, 129, 0.05)" />
          <line x1="50%" y1="0" x2="50%" y2="100%" stroke="rgba(16, 185, 129, 0.05)" />
          <line x1="70%" y1="0" x2="70%" y2="100%" stroke="rgba(16, 185, 129, 0.05)" />
          <line x1="90%" y1="0" x2="90%" y2="100%" stroke="rgba(16, 185, 129, 0.05)" />
          
          <line x1="0" y1="20%" x2="100%" y2="20%" stroke="rgba(16, 185, 129, 0.05)" />
          <line x1="0" y1="40%" x2="100%" y2="40%" stroke="rgba(16, 185, 129, 0.05)" />
          <line x1="0" y1="60%" x2="100%" y2="60%" stroke="rgba(16, 185, 129, 0.05)" />
          <line x1="0" y1="80%" x2="100%" y2="80%" stroke="rgba(16, 185, 129, 0.05)" />

          {/* Camera Field of View Cone */}
          <path 
            d="M 50% 90% L 20% 0 L 80% 0 Z" 
            fill="rgba(0, 255, 102, 0.02)" 
            stroke="rgba(0, 255, 102, 0.1)" 
            strokeWidth="1.5"
            strokeDasharray="4,4"
          />

          {/* Danger/Restricted Sector Red Box */}
          <rect 
            x="60%" y="15%" width="30%" height="25%" 
            fill="rgba(239, 68, 68, 0.04)" 
            stroke="rgba(239, 68, 68, 0.25)" 
            strokeWidth="1.5"
            strokeDasharray="5,3"
          />
          <text x="75%" y="28%" textAnchor="middle" fill="rgba(239, 68, 68, 0.6)" fontSize="9" fontFamily="Share Tech Mono">
            RESTRICTED ZONE HOTEL-4
          </text>

          {/* Render friendly units */}
          {friendlies.map((f, i) => (
            <g key={i}>
              <circle cx={`${f.x * 100}%`} cy={`${f.y * 100}%`} r="6" fill="rgba(59, 130, 246, 0.3)" stroke="#3b82f6" strokeWidth="1" />
              <text x={`${f.x * 100}%`} y={`${f.y * 100 - 10}%`} textAnchor="middle" fill="#3b82f6" fontSize="8" fontFamily="Share Tech Mono">
                {f.name}
              </text>
            </g>
          ))}

          {/* Render movement trails */}
          {Object.entries(trails).map(([id, points]) => {
            if (points.length < 2) return null;
            const pathStr = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x * 100}% ${p.y * 100}%`).join(' ');
            return (
              <path 
                key={`trail-${id}`} 
                d={pathStr} 
                fill="none" 
                stroke="rgba(239, 68, 68, 0.4)" 
                strokeWidth="1.5" 
                strokeDasharray="3,3" 
              />
            );
          })}

          {/* Render active targets */}
          {detections.map((det) => {
            if (det.status === 'LOST') return null;
            
            const x = (det.bbox[0] + det.bbox[2]) / 2;
            const y = (det.bbox[1] + det.bbox[3]) / 2;
            
            const isCivilian = det.vehicle_type === 'Civilian Vehicle';
            const color = isCivilian ? '#f59e0b' : '#ef4444';
            const bgColor = isCivilian ? 'rgba(245, 158, 11, 0.2)' : 'rgba(239, 68, 68, 0.2)';
            
            return (
              <g key={`target-${det.tracking_id}`}>
                {/* Tracked Target Icon */}
                <circle 
                  cx={`${x * 100}%`} 
                  cy={`${y * 100}%`} 
                  r="14" 
                  fill={bgColor} 
                  stroke={color} 
                  strokeWidth="1.5" 
                  className="animate-pulse"
                />
                
                {/* Heading vector arrow */}
                <line 
                  x1={`${x * 100}%`} 
                  y1={`${y * 100}%`} 
                  x2={`${(x + 0.05 * Math.cos((det.heading * Math.PI) / 180)) * 100}%`} 
                  y2={`${(y + 0.05 * Math.sin((det.heading * Math.PI) / 180)) * 100}%`} 
                  stroke={color} 
                  strokeWidth="2" 
                  markerEnd="url(#arrow)"
                />

                {/* Target details overlay */}
                <rect 
                  x={`${x * 100 + 18}%`} 
                  y={`${y * 100 - 15}%`} 
                  width="70" 
                  height="30" 
                  fill="rgba(5, 10, 8, 0.85)" 
                  stroke={color} 
                  strokeWidth="0.5" 
                  rx="3"
                />
                <text x={`${x * 100 + 22}%`} y={`${y * 100 - 5}%`} fill={color} fontSize="8" fontFamily="Share Tech Mono" fontWeight="bold">
                  ID: #{det.tracking_id}
                </text>
                <text x={`${x * 100 + 22}%`} y={`${y * 100 + 5}%`} fill="#e2e8f0" fontSize="7" fontFamily="Share Tech Mono">
                  {det.vehicle_type.substring(0, 15)}
                </text>
                <text x={`${x * 100 + 22}%`} y={`${y * 100 + 12}%`} fill="#10b981" fontSize="7" fontFamily="Share Tech Mono">
                  {Math.round(det.distance)}m | {Math.round(det.speed)}kmh
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
