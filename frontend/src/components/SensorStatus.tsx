import React from 'react';
import { useSystem } from '../context/SystemContext';
import { Camera, Radio, Compass, ShieldAlert, Cpu, Eye } from 'lucide-react';

export const SensorStatus: React.FC = () => {
  const { sensors } = useSystem();

  const getIcon = (name: string) => {
    switch (name) {
      case 'EO Camera': return <Camera size={14} className="text-tactical-bright" />;
      case 'Thermal Camera': return <Eye size={14} className="text-tactical-yellow animate-pulse" />;
      case 'Radar': return <Radio size={14} className="text-tactical-green" />;
      case 'GPS': return <Compass size={14} className="text-tactical-blue" />;
      default: return <Cpu size={14} className="text-tactical-muted" />;
    }
  };

  return (
    <div className="w-full h-full glass-panel rounded-lg p-4 border-tactical-bright/20 flex flex-col font-mono text-xs">
      <div className="flex items-center space-x-2 border-b border-tactical-bright/20 pb-2 mb-3">
        <Radio className="text-tactical-green" size={16} />
        <h2 className="font-bold tracking-widest text-tactical-green">TELEMETRY SENSOR MATRIX</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 flex-1 overflow-y-auto max-h-[300px]">
        {Object.entries(sensors).map(([name, data]) => {
          return (
            <div 
              key={name} 
              className={`p-3 rounded border transition-all ${
                data.is_simulated 
                  ? 'bg-tactical-dark/40 border-tactical-border/20' 
                  : 'bg-tactical-bright/5 border-tactical-bright/35'
              }`}
            >
              {/* Header */}
              <div className="flex justify-between items-center mb-2">
                <div className="flex items-center space-x-1.5 font-bold">
                  {getIcon(name)}
                  <span className="text-white">{name.toUpperCase()}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <span className={`w-1.5 h-1.5 rounded-full ${
                    data.status === 'ONLINE' ? 'bg-tactical-green animate-pulse' : 'bg-tactical-red'
                  }`}></span>
                  <span className={`text-[9px] ${
                    data.status === 'ONLINE' ? 'text-tactical-green' : 'text-tactical-red'
                  }`}>{data.status}</span>
                </div>
              </div>

              {/* simulated/real flag */}
              <div className="mb-2">
                {data.is_simulated ? (
                  <span className="inline-block bg-tactical-yellow/10 border border-tactical-yellow/20 text-tactical-yellow text-[8px] px-1.5 py-0.5 rounded">
                    SIMULATED SENSOR
                  </span>
                ) : (
                  <span className="inline-block bg-tactical-bright/10 border border-tactical-bright/25 text-tactical-bright text-[8px] px-1.5 py-0.5 rounded">
                    REAL INTERFACE LINK
                  </span>
                )}
              </div>

              {/* readings detail */}
              <div className="space-y-1 text-[10px] text-tactical-muted">
                {Object.entries(data.readings).map(([key, value]) => (
                  <div key={key} className="flex justify-between">
                    <span className="capitalize">{key.replace('_', ' ')}:</span>
                    <span className="text-white font-bold">
                      {typeof value === 'number' ? value.toFixed(4) : String(value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
