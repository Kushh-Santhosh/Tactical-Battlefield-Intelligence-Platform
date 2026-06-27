import React from 'react';
import { useSystem } from '../context/SystemContext';
import { ListTodo, ShieldAlert, Terminal, Eye, Sliders } from 'lucide-react';

export const Timeline: React.FC = () => {
  const { events, setSelectedTrackId, addSystemEvent } = useSystem();

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'ALERT': return <ShieldAlert size={12} className="text-tactical-red" />;
      case 'DETECTION': return <Eye size={12} className="text-tactical-green" />;
      case 'SYSTEM': return <Terminal size={12} className="text-tactical-blue" />;
      default: return <Sliders size={12} className="text-tactical-muted" />;
    }
  };

  const getEventBorderClass = (type: string) => {
    switch (type) {
      case 'ALERT': return 'border-l-2 border-l-tactical-red bg-tactical-red/5';
      case 'DETECTION': return 'border-l-2 border-l-tactical-green bg-tactical-green/5';
      case 'SYSTEM': return 'border-l-2 border-l-tactical-blue bg-tactical-blue/5';
      default: return 'border-l-2 border-l-tactical-muted bg-tactical-dark/30';
    }
  };

  const handleEventClick = (event: any) => {
    // If the message contains a target ID, extract and select it
    // Example: "Static Image Target Recognized: #101" or similar
    const match = event.message.match(/#(\d+)/);
    if (match && match[1]) {
      const tid = parseInt(match[1]);
      setSelectedTrackId(tid);
    }
  };

  return (
    <div className="w-full h-full glass-panel rounded-lg p-4 border-tactical-bright/20 flex flex-col font-mono text-xs">
      <div className="flex items-center justify-between border-b border-tactical-bright/20 pb-2 mb-3">
        <div className="flex items-center space-x-2 text-tactical-green">
          <ListTodo size={16} />
          <h2 className="font-bold tracking-widest uppercase">Target & Event Timeline</h2>
        </div>
        <div className="text-[10px] text-tactical-muted">SECTOR LOG RECORD</div>
      </div>

      {/* Events scrolling feed */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-2 max-h-[300px]">
        {events.length > 0 ? (
          events.map((e) => (
            <div 
              key={e.id}
              onClick={() => handleEventClick(e)}
              className={`p-2.5 rounded border border-tactical-border/10 cursor-pointer hover:border-tactical-bright/40 transition-all flex items-start space-x-2.5 ${getEventBorderClass(e.event_type)}`}
            >
              <div className="mt-0.5">{getEventIcon(e.event_type)}</div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center mb-0.5">
                  <span className="text-white font-bold text-[10px] uppercase truncate">
                    {e.event_type}
                  </span>
                  <span className="text-[8px] text-tactical-muted">
                    {new Date(e.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <p className="text-[11px] text-[#e2e8f0] leading-snug break-words">
                  {e.message}
                </p>
                {e.details && (
                  <p className="text-[9px] text-tactical-muted mt-1 leading-relaxed border-t border-tactical-border/10 pt-1">
                    {e.details}
                  </p>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="h-full flex items-center justify-center text-tactical-muted py-6">
            NO TACTICAL EVENTS RECORDED
          </div>
        )}
      </div>
    </div>
  );
};
