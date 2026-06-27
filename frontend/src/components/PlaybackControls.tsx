import React, { useEffect, useState } from 'react';
import { useSystem } from '../context/SystemContext';
import { Play, Pause, SkipBack, SkipForward, RefreshCw, Layers } from 'lucide-react';

export const PlaybackControls: React.FC = () => {
  const { 
    playbackMode, 
    setPlaybackMode, 
    replayHistory, 
    replayIndex, 
    setReplayIndex,
    clearReplayHistory,
    addSystemEvent
  } = useSystem();

  const [isPlaying, setIsPlaying] = useState(false);
  const [playSpeed, setPlaySpeed] = useState(1); // multiplier

  // Auto scrub if play is active
  useEffect(() => {
    if (!isPlaying || !playbackMode || replayHistory.length === 0) return;

    const interval = setInterval(() => {
      setReplayIndex(prev => {
        if (prev >= replayHistory.length - 1) {
          // loop or pause
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 300 / playSpeed);

    return () => clearInterval(interval);
  }, [isPlaying, playbackMode, replayHistory.length, playSpeed]);

  const togglePlaybackMode = () => {
    const nextMode = !playbackMode;
    setPlaybackMode(nextMode);
    setIsPlaying(false);
    
    if (nextMode) {
      addSystemEvent("SYSTEM", "Replay Mode Activated", "Suspending live feed telemetry mapping.");
      // Seed index at start or end of history
      setReplayIndex(Math.max(0, replayHistory.length - 1));
    } else {
      addSystemEvent("SYSTEM", "Live Mode Activated", "Re-synchronizing real-time telemetry sensor grid.");
    }
  };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setReplayIndex(parseInt(e.target.value));
  };

  const stepBackward = () => {
    setReplayIndex(prev => Math.max(0, prev - 1));
  };

  const stepForward = () => {
    setReplayIndex(prev => Math.min(replayHistory.length - 1, prev + 1));
  };

  return (
    <div className="w-full glass-panel rounded-lg p-4 border-tactical-bright/20 flex flex-col md:flex-row items-center justify-between gap-4 font-mono text-xs">
      {/* Mode toggle button */}
      <div className="flex items-center space-x-3">
        <button
          onClick={togglePlaybackMode}
          className={`px-4 py-2 border rounded uppercase tracking-wider font-bold transition-all flex items-center space-x-2 ${
            playbackMode 
              ? 'bg-tactical-yellow/10 border-tactical-yellow/40 text-tactical-yellow' 
              : 'bg-tactical-bright/10 border-tactical-bright/40 text-tactical-bright hover:bg-tactical-bright/20'
          }`}
        >
          <Layers size={14} className={playbackMode ? 'animate-pulse' : ''} />
          <span>{playbackMode ? 'REPLAY MODE' : 'LIVE TELEMETRY'}</span>
        </button>
        <span className="text-[10px] text-tactical-muted hidden lg:inline">
          {replayHistory.length} FRAMES BUFFERED
        </span>
      </div>

      {/* Replay controller panels */}
      {playbackMode && (
        <div className="flex-1 flex flex-col md:flex-row items-center gap-4 w-full">
          {/* Controls */}
          <div className="flex items-center space-x-2">
            <button 
              onClick={stepBackward} 
              disabled={replayIndex === 0}
              className="p-2 border border-tactical-border/20 rounded hover:border-tactical-bright hover:text-tactical-green disabled:opacity-40 disabled:hover:border-tactical-border/20"
            >
              <SkipBack size={14} />
            </button>
            <button 
              onClick={() => setIsPlaying(!isPlaying)} 
              className="p-2 border border-tactical-bright/40 text-tactical-green rounded hover:bg-tactical-bright/10"
            >
              {isPlaying ? <Pause size={14} /> : <Play size={14} />}
            </button>
            <button 
              onClick={stepForward} 
              disabled={replayIndex >= replayHistory.length - 1}
              className="p-2 border border-tactical-border/20 rounded hover:border-tactical-bright hover:text-tactical-green disabled:opacity-40 disabled:hover:border-tactical-border/20"
            >
              <SkipForward size={14} />
            </button>
            
            {/* Speed select */}
            <select
              value={playSpeed}
              onChange={(e) => setPlaySpeed(parseFloat(e.target.value))}
              className="bg-tactical-dark border border-tactical-border/20 text-white rounded p-1 text-[10px]"
            >
              <option value={0.5}>0.5x</option>
              <option value={1}>1.0x</option>
              <option value={2}>2.0x</option>
            </select>
          </div>

          {/* Slider */}
          <div className="flex-1 flex items-center space-x-3 w-full">
            <input 
              type="range" 
              min={0}
              max={Math.max(0, replayHistory.length - 1)}
              value={replayIndex}
              onChange={handleSliderChange}
              className="flex-1 accent-tactical-green bg-tactical-dark border border-tactical-border/10 rounded h-1.5 cursor-pointer"
            />
            <span className="text-[10px] text-white min-w-[70px] text-right">
              F: {replayIndex + 1}/{replayHistory.length}
            </span>
          </div>

          <button
            onClick={() => {
              clearReplayHistory();
              setPlaybackMode(false);
              setIsPlaying(false);
            }}
            className="p-2 border border-tactical-red/35 text-tactical-red rounded hover:bg-tactical-red/10 flex items-center space-x-1"
          >
            <RefreshCw size={12} />
            <span className="text-[9px] uppercase font-bold">RESET BUFFER</span>
          </button>
        </div>
      )}

      {/* Telemetry frame timestamp preview */}
      {!playbackMode && (
        <div className="flex items-center space-x-2 text-[10px] text-tactical-bright">
          <span className="w-2 h-2 bg-tactical-green rounded-full animate-ping"></span>
          <span>STREAMING ACTIVE</span>
        </div>
      )}
    </div>
  );
};
