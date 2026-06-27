import React from 'react';
import { useSystem } from '../context/SystemContext';
import { HelpCircle, Shield, Target, Compass, Award } from 'lucide-react';

export const ExplainabilityPanel: React.FC = () => {
  const { detections, selectedTrackId, setSelectedTrackId } = useSystem();

  // Find currently selected detection
  const selectedDet = detections.find(d => d.tracking_id === selectedTrackId && d.status !== 'LOST');

  return (
    <div className="w-full h-full glass-panel rounded-lg p-4 border-tactical-bright/20 flex flex-col font-mono text-xs">
      <div className="flex items-center space-x-2 border-b border-tactical-bright/20 pb-2 mb-3">
        <HelpCircle className="text-tactical-green" size={16} />
        <h2 className="font-bold tracking-widest text-tactical-green">AI CLASSIFICATION EXPLAINABILITY</h2>
      </div>

      {selectedDet ? (
        <div className="flex-1 flex flex-col space-y-4 overflow-y-auto pr-1">
          {/* Target Title Card */}
          <div className="bg-tactical-dark/80 p-3 border border-tactical-bright/30 rounded relative overflow-hidden">
            <div className="absolute top-1 right-2 text-[10px] text-tactical-muted">
              TRACK: #{selectedDet.tracking_id}
            </div>
            <h3 className="text-sm font-bold text-tactical-green glow-text-green mb-1">
              {selectedDet.vehicle_type.toUpperCase()}
            </h3>
            
            {/* Confidence Bar */}
            <div className="space-y-1 mt-2">
              <div className="flex justify-between text-[10px]">
                <span className="text-tactical-muted">AI CONFIDENCE LEVEL</span>
                <span className="text-tactical-green font-bold">{(selectedDet.confidence * 100).toFixed(0)}%</span>
              </div>
              <div className="w-full bg-tactical-dark/50 border border-tactical-border/30 h-2.5 rounded p-[1px]">
                <div 
                  className="bg-tactical-green h-full rounded transition-all duration-300"
                  style={{ width: `${selectedDet.confidence * 100}%` }}
                ></div>
              </div>
            </div>
          </div>

          {/* Telemetry info */}
          <div className="grid grid-cols-2 gap-2 text-[10px]">
            <div className="bg-tactical-dark/40 p-2 border border-tactical-border/10 rounded flex flex-col justify-between">
              <span className="text-tactical-muted">SPEED ESTIMATE</span>
              <span className="text-white font-bold text-xs mt-1">{selectedDet.speed.toFixed(1)} km/h</span>
            </div>
            <div className="bg-tactical-dark/40 p-2 border border-tactical-border/10 rounded flex flex-col justify-between">
              <span className="text-tactical-muted">DISTANCE ESTIMATE</span>
              <span className="text-white font-bold text-xs mt-1">{selectedDet.distance.toFixed(1)} m</span>
            </div>
            <div className="bg-tactical-dark/40 p-2 border border-tactical-border/10 rounded flex flex-col justify-between">
              <span className="text-tactical-muted">HEADING VECTOR</span>
              <span className="text-white font-bold text-xs mt-1">{selectedDet.heading.toFixed(1)}°</span>
            </div>
            <div className="bg-tactical-dark/40 p-2 border border-tactical-border/10 rounded flex flex-col justify-between">
              <span className="text-tactical-muted">ORIENTATION</span>
              <span className="text-white font-bold text-xs mt-1">{selectedDet.orientation}</span>
            </div>
          </div>

          {/* Feature explanations */}
          <div className="space-y-2 flex-1">
            <h4 className="font-bold text-tactical-muted text-[10px] uppercase border-b border-tactical-border/15 pb-1">
              VISUAL RECOGNITION CORRELATION
            </h4>
            <ul className="space-y-2 pr-1">
              {selectedDet.explainability.map((exp, idx) => (
                <li 
                  key={idx} 
                  className="bg-tactical-bright/5 border border-tactical-bright/10 p-2.5 rounded text-[11px] leading-relaxed flex items-start space-x-2 text-tactical-muted"
                >
                  <span className="text-tactical-green font-bold mt-0.5">•</span>
                  <span>{exp}</span>
                </li>
              ))}
            </ul>
          </div>

          <button 
            onClick={() => setSelectedTrackId(null)}
            className="w-full py-1.5 border border-tactical-border/30 hover:border-tactical-bright text-[10px] uppercase tracking-widest rounded bg-tactical-dark text-tactical-muted hover:text-tactical-green transition-all"
          >
            DISMISS SELECTION
          </button>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-center text-tactical-muted p-4 space-y-3">
          <Target size={36} className="text-tactical-muted/40 animate-pulse-slow" />
          <p className="max-w-[180px] leading-relaxed">
            SELECT A TRACK ON THE RADAR, TACTICAL MAP, OR TIMELINE TO VIEW CLASSIFICATION EXPLAINABILITY
          </p>
          
          {/* List of active tracks to click directly */}
          {detections.filter(d => d.status === 'TRACKING').length > 0 && (
            <div className="w-full space-y-1.5 mt-4">
              <span className="text-[10px] text-tactical-bright font-bold uppercase tracking-wider block text-left">
                ACTIVE TARGET TRACKS
              </span>
              <div className="max-h-28 overflow-y-auto space-y-1 text-left w-full">
                {detections.filter(d => d.status === 'TRACKING').map(d => (
                  <button 
                    key={d.tracking_id}
                    onClick={() => setSelectedTrackId(d.tracking_id)}
                    className="w-full px-2 py-1.5 rounded bg-tactical-bright/5 hover:bg-tactical-bright/15 border border-tactical-border/20 text-white flex justify-between items-center transition-all"
                  >
                    <span>ID #{d.tracking_id} - {d.vehicle_type}</span>
                    <span className="text-tactical-green font-bold">{(d.confidence * 100).toFixed(0)}%</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
