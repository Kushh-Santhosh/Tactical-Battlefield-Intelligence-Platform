import React from 'react';
import { useSystem } from '../context/SystemContext';
import { Sliders, Download, Globe, Palette, LayoutGrid, Cloudy } from 'lucide-react';

export const SettingsPanel: React.FC = () => {
  const { settings, updateSettings, downloadReport, addSystemEvent, weather, updateWeather } = useSystem();

  const handleThresholdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    updateSettings(val, settings.sensitivity, settings.theme, settings.layout);
  };

  const handleSensitivityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    updateSettings(settings.threshold, val, settings.theme, settings.layout);
  };

  const handleThemeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    updateSettings(settings.threshold, settings.sensitivity, e.target.value, settings.layout);
    addSystemEvent("SYSTEM", `UI Theme Switched: ${e.target.value}`);
  };

  const handleLayoutChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    updateSettings(settings.threshold, settings.sensitivity, settings.theme, e.target.value);
    addSystemEvent("SYSTEM", `UI Grid Layout Switched: ${e.target.value}`);
  };

  return (
    <div className="w-full glass-panel rounded-lg p-4 border-tactical-bright/20 flex flex-col font-mono text-xs space-y-4">
      <div className="flex items-center space-x-2 border-b border-tactical-bright/20 pb-2 mb-1">
        <Sliders className="text-tactical-green" size={16} />
        <h2 className="font-bold tracking-widest uppercase text-tactical-green">CALIBRATION & REPORTS</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Sliders Calibration */}
        <div className="space-y-3">
          <h3 className="font-bold text-tactical-bright uppercase border-b border-tactical-border/10 pb-1 text-[10px]">
            AI RECOGNITION CONSTANTS
          </h3>
          
          <div className="space-y-1">
            <div className="flex justify-between">
              <span>DETECTION CONFIDENCE THRESHOLD</span>
              <span className="text-tactical-green font-bold">{(settings.threshold * 100).toFixed(0)}%</span>
            </div>
            <input 
              type="range"
              min="0.1"
              max="0.9"
              step="0.05"
              value={settings.threshold}
              onChange={handleThresholdChange}
              className="w-full accent-tactical-green bg-tactical-dark h-1 cursor-pointer rounded"
            />
            <span className="text-[8px] text-tactical-muted block">
              Filters target bounding boxes below this certainty.
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between">
              <span>TRACKING PERSISTENCE SENSITIVITY</span>
              <span className="text-tactical-green font-bold">{(settings.sensitivity * 100).toFixed(0)}%</span>
            </div>
            <input 
              type="range"
              min="0.1"
              max="0.9"
              step="0.05"
              value={settings.sensitivity}
              onChange={handleSensitivityChange}
              className="w-full accent-tactical-green bg-tactical-dark h-1 cursor-pointer rounded"
            />
            <span className="text-[8px] text-tactical-muted block">
              Adjusts recovery frames limit for lost object paths.
            </span>
          </div>
        </div>

        {/* System Settings Options */}
        <div className="space-y-3">
          <h3 className="font-bold text-tactical-bright uppercase border-b border-tactical-border/10 pb-1 text-[10px]">
            INTERFACE CUSTOMIZATION
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="flex items-center space-x-1 text-tactical-muted">
                <Palette size={10} />
                <span>THEME</span>
              </label>
              <select
                value={settings.theme}
                onChange={handleThemeChange}
                className="w-full bg-tactical-dark border border-tactical-border/20 rounded p-1.5 text-white"
              >
                <option value="tactical-green">TACTICAL GREEN</option>
                <option value="amber-warning">AMBER WARNING</option>
                <option value="cyan-grid">CYAN GRID</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="flex items-center space-x-1 text-tactical-muted">
                <LayoutGrid size={10} />
                <span>LAYOUT</span>
              </label>
              <select
                value={settings.layout}
                onChange={handleLayoutChange}
                className="w-full bg-tactical-dark border border-tactical-border/20 rounded p-1.5 text-white"
              >
                <option value="grid-standard">STANDARD GRID</option>
                <option value="grid-compact">COMPACT VIEW</option>
                <option value="grid-expanded">EXPANDED HUD</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="flex items-center space-x-1 text-tactical-muted">
                <Globe size={10} />
                <span>LANGUAGE</span>
              </label>
              <select
                disabled
                className="w-full bg-tactical-dark/50 border border-tactical-border/10 rounded p-1.5 text-tactical-muted cursor-not-allowed"
              >
                <option value="en">ENGLISH (ACTIVE)</option>
                <option value="de">GERMAN (STANDBY)</option>
                <option value="fr">FRENCH (STANDBY)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="flex items-center space-x-1 text-tactical-bright font-bold">
                <Cloudy size={10} />
                <span>WEATHER (SIM)</span>
              </label>
              <select
                value={weather}
                onChange={(e) => updateWeather(e.target.value)}
                className="w-full bg-tactical-dark border border-tactical-border/20 rounded p-1.5 text-white"
              >
                <option value="Clear">CLEAR SKY</option>
                <option value="Fog">HEAVY FOG</option>
                <option value="Rain">RAIN STORM</option>
                <option value="Smoke">SMOKE SCREEN</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Reports exporting block */}
      <div className="border-t border-tactical-border/10 pt-3 mt-1">
        <h3 className="font-bold text-tactical-bright uppercase mb-2 text-[10px] flex items-center space-x-1">
          <Download size={10} />
          <span>INTELLIGENCE DATA EXPORTS</span>
        </h3>
        <div className="grid grid-cols-3 gap-3">
          <button
            onClick={() => downloadReport('pdf')}
            className="py-2 border border-tactical-bright/30 bg-tactical-bright/5 hover:bg-tactical-bright/15 text-tactical-green uppercase tracking-widest font-bold rounded flex items-center justify-center space-x-1.5 transition-all"
          >
            <Download size={12} />
            <span>EXPORT PDF</span>
          </button>
          <button
            onClick={() => downloadReport('csv')}
            className="py-2 border border-tactical-border/30 bg-tactical-dark hover:bg-tactical-border/15 text-white uppercase tracking-widest font-bold rounded flex items-center justify-center space-x-1.5 transition-all"
          >
            <Download size={12} />
            <span>EXPORT CSV</span>
          </button>
          <button
            onClick={() => downloadReport('json')}
            className="py-2 border border-tactical-border/30 bg-tactical-dark hover:bg-tactical-border/15 text-white uppercase tracking-widest font-bold rounded flex items-center justify-center space-x-1.5 transition-all"
          >
            <Download size={12} />
            <span>EXPORT JSON</span>
          </button>
        </div>
      </div>
    </div>
  );
};
