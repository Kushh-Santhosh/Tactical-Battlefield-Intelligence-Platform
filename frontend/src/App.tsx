import React, { useState, useEffect } from 'react';
import { useSystem } from './context/SystemContext';
import { StartupSequence } from './components/StartupSequence';
import { HUDDashboard } from './components/HUDDashboard';
import { TacticalMap } from './components/TacticalMap';
import { SensorStatus } from './components/SensorStatus';
import { ExplainabilityPanel } from './components/ExplainabilityPanel';
import { PlaybackControls } from './components/PlaybackControls';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { Timeline } from './components/Timeline';
import { SettingsPanel } from './components/SettingsPanel';
import { AIPerformance } from './components/AIPerformance';
import { Diagnostics } from './components/Diagnostics';
import { AIProvidersPanel } from './components/AIProvidersPanel';
import { ShieldAlert, BarChart3, Radio, HelpCircle, Activity, Settings, Terminal } from 'lucide-react';

const DashboardContent: React.FC = () => {
  const { 
    settings, 
    error, 
    triggerDemoMode, 
    webcamActive, 
    setWebcamActive, 
    playbackMode, 
    setPlaybackMode,
    addSystemEvent 
  } = useSystem();

  const [activeTab, setActiveTab] = useState<'hud' | 'performance' | 'diagnostics' | 'providers'>('hud');

  // Keyboard shortcuts configuration
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Avoid triggering when user is in input text boxes
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'SELECT') {
        return;
      }

      switch (e.key.toLowerCase()) {
        case '1':
          setActiveTab('hud');
          break;
        case '2':
          setActiveTab('performance');
          break;
        case '3':
          setActiveTab('diagnostics');
          break;
        case '4':
          setActiveTab('providers');
          break;
        case 'd':
          triggerDemoMode();
          break;
        case 'w':
          setWebcamActive(!webcamActive);
          break;
        case 'l':
          setPlaybackMode(!playbackMode);
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [webcamActive, playbackMode, triggerDemoMode]);

  return (
    <div className="min-h-screen bg-[#030806] text-[#e2e8f0] p-4 lg:p-6 space-y-4 relative overflow-x-hidden select-none font-mono">
      {/* HUD scanlines */}
      <div className="fixed inset-0 pointer-events-none scanline-overlay z-40 opacity-75"></div>

      {/* Global alert banner if error exists */}
      {error && (
        <div className="bg-tactical-red/10 border border-tactical-red text-tactical-red p-3 rounded flex items-center space-x-2 text-xs">
          <ShieldAlert size={16} />
          <span><b>ALERT DETECTED:</b> {error}</span>
        </div>
      )}

      {/* Tab Navigation header */}
      <div className="flex space-x-2 border-b border-tactical-border/15 pb-2">
        <button
          onClick={() => setActiveTab('hud')}
          className={`px-4 py-2 border rounded uppercase text-[10px] tracking-widest font-bold transition-all ${
            activeTab === 'hud'
              ? 'bg-tactical-bright/15 border-tactical-bright text-tactical-green'
              : 'border-transparent text-tactical-muted hover:text-white'
          }`}
        >
          1. Tactical HUD
        </button>
        <button
          onClick={() => setActiveTab('performance')}
          className={`px-4 py-2 border rounded uppercase text-[10px] tracking-widest font-bold transition-all ${
            activeTab === 'performance'
              ? 'bg-tactical-bright/15 border-tactical-bright text-tactical-green'
              : 'border-transparent text-tactical-muted hover:text-white'
          }`}
        >
          2. AI Performance
        </button>
        <button
          onClick={() => setActiveTab('providers')}
          className={`px-4 py-2 border rounded uppercase text-[10px] tracking-widest font-bold transition-all ${
            activeTab === 'providers'
              ? 'bg-tactical-bright/15 border-tactical-bright text-tactical-green'
              : 'border-transparent text-tactical-muted hover:text-white'
          }`}
        >
          4. AI Providers
        </button>
      </div>

      {/* Render active tabs */}
      {activeTab === 'hud' && (
        <>
          {/* Main Row 1: HUD dashboard stream & Radar */}
          <HUDDashboard />

          {/* Main Row 2: Playback / Replay Scrub bar */}
          <PlaybackControls />

          {/* Main Grid depending on layout settings */}
          {settings.layout === 'grid-compact' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TacticalMap />
              <Timeline />
              <SensorStatus />
              <SettingsPanel />
            </div>
          ) : settings.layout === 'grid-expanded' ? (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
              <div className="lg:col-span-2 space-y-4">
                <TacticalMap />
                <SensorStatus />
              </div>
              <div className="space-y-4">
                <ExplainabilityPanel />
                <Timeline />
              </div>
              <div className="space-y-4">
                <AnalyticsDashboard />
                <SettingsPanel />
              </div>
            </div>
          ) : (
            // Default standard command center grid
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Col 1 */}
              <div className="space-y-4 flex flex-col">
                <TacticalMap />
                <SensorStatus />
              </div>
              
              {/* Col 2 */}
              <div className="space-y-4 flex flex-col">
                <AnalyticsDashboard />
                <SettingsPanel />
              </div>

              {/* Col 3 */}
              <div className="space-y-4 flex flex-col">
                <ExplainabilityPanel />
                <Timeline />
              </div>
            </div>
          )}
        </>
      )}

      {activeTab === 'performance' && <AIPerformance />}
      {activeTab === 'diagnostics' && <Diagnostics />}
      {activeTab === 'providers' && <AIProvidersPanel />}

      {/* Keyboard shortcuts helper bar */}
      <div className="flex flex-wrap gap-4 text-[9px] text-tactical-muted bg-tactical-dark/30 border border-tactical-border/10 p-2.5 rounded-lg justify-center">
        <span>SHORTCUTS:</span>
        <span><kbd className="bg-black/60 px-1 border border-tactical-border/20 rounded">[1]</kbd> HUD VIEW</span>
        <span><kbd className="bg-black/60 px-1 border border-tactical-border/20 rounded">[2]</kbd> AI STATS</span>
        <span><kbd className="bg-black/60 px-1 border border-tactical-border/20 rounded">[3]</kbd> SYSTEM DIAGS</span>
        <span><kbd className="bg-black/60 px-1 border border-tactical-border/20 rounded">[4]</kbd> AI PROVIDERS</span>
        <span><kbd className="bg-black/60 px-1 border border-tactical-border/20 rounded">[D]</kbd> TRIGGER DEMO</span>
        <span><kbd className="bg-black/60 px-1 border border-tactical-border/20 rounded">[W]</kbd> WEBCAM TOGGLE</span>
        <span><kbd className="bg-black/60 px-1 border border-tactical-border/20 rounded">[L]</kbd> REPLAY SCRUB TOGGLE</span>
      </div>

      {/* Footer credits */}
      <footer className="w-full text-center text-[9px] text-tactical-muted pt-6 border-t border-tactical-border/10">
        AEGIS DECISION SUPPORT SYSTEM • SECURE OBSERVATIONAL TELEMETRY LINK ACTIVE • INNOVATION CONTEXT
      </footer>
    </div>
  );
};

export const App: React.FC = () => {
  const { isInitialized } = useSystem();

  return (
    <>
      {!isInitialized ? <StartupSequence /> : <DashboardContent />}
    </>
  );
};

export default App;
