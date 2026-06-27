import React, { useState, useEffect } from 'react';
import { useSystem } from '../context/SystemContext';
import { Key, ShieldCheck, ShieldAlert, Cpu, Brain, Check, X, RefreshCw } from 'lucide-react';

export const AIProvidersPanel: React.FC = () => {
  const {
    providerStatus,
    fetchProviderStatus,
    saveProviderKeys,
    testGeminiKey,
    testRoboflowKey,
    addSystemEvent
  } = useSystem();

  const [geminiKey, setGeminiKey] = useState('');
  const [roboflowKey, setRoboflowKey] = useState('');
  const [project, setProject] = useState('');
  const [version, setVersion] = useState('1');

  // Connection testing states
  const [testingGemini, setTestingGemini] = useState(false);
  const [geminiTestResult, setGeminiTestResult] = useState<'success' | 'failed' | null>(null);

  const [testingRoboflow, setTestingRoboflow] = useState(false);
  const [roboflowTestResult, setRoboflowTestResult] = useState<'success' | 'failed' | null>(null);

  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Sync inputs with loaded status keys on mount
  useEffect(() => {
    if (providerStatus) {
      setProject(providerStatus.roboflow_project || '');
      setVersion(providerStatus.roboflow_version || '1');
      // API Keys are kept masked/empty for security but we load if connected is true
      if (providerStatus.gemini_connected) {
        setGeminiKey('••••••••••••••••••••••••••••••••••••');
      }
      if (providerStatus.roboflow_connected) {
        setRoboflowKey('••••••••••••••••••••');
      }
    }
  }, [providerStatus]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveStatus('SAVING...');
    
    // If keys contain the dots placeholder, preserve the existing value on backend
    const cleanGemini = geminiKey.includes('•••') ? (providerStatus?.gemini_connected ? 'PRESERVE' : '') : geminiKey;
    const cleanRoboflow = roboflowKey.includes('•••') ? (providerStatus?.roboflow_connected ? 'PRESERVE' : '') : roboflowKey;

    const ok = await saveProviderKeys(cleanGemini, cleanRoboflow, project, version);
    if (ok) {
      setSaveStatus('CONFIGURATION SECURED SUCCESSFULLY');
      setTimeout(() => setSaveStatus(null), 3000);
      addSystemEvent("SYSTEM", "AI credentials stored", "Written to local development environment file");
    } else {
      setSaveStatus('ERROR SECURING CONFIGURATION');
    }
  };

  const handleTestGemini = async () => {
    setTestingGemini(true);
    setGeminiTestResult(null);
    console.log("[DEBUG FRONTEND] Test Connection button clicked: Google Gemini");
    
    const keyToTest = geminiKey.includes('•••') ? '' : geminiKey; 
    const ok = await testGeminiKey(keyToTest);
    
    setTestingGemini(false);
    setGeminiTestResult(ok ? 'success' : 'failed');
  };

  const handleTestRoboflow = async () => {
    setTestingRoboflow(true);
    setRoboflowTestResult(null);
    console.log("[DEBUG FRONTEND] Test Connection button clicked: Roboflow");
    
    const keyToTest = roboflowKey.includes('•••') ? '' : roboflowKey;
    const ok = await testRoboflowKey(keyToTest, project, version);
    
    setTestingRoboflow(false);
    setRoboflowTestResult(ok ? 'success' : 'failed');
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchProviderStatus();
    setIsRefreshing(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 font-mono">
      {/* Left Columns: Config Form */}
      <div className="lg:col-span-2 space-y-6">
        <div className="glass-panel rounded-lg p-5 border-tactical-bright/20 flex flex-col space-y-4">
          <div className="flex items-center space-x-2 border-b border-tactical-bright/20 pb-3 mb-2">
            <Key className="text-tactical-green shrink-0 animate-pulse-slow" size={18} />
            <div>
              <h2 className="font-bold text-sm tracking-widest text-tactical-green glow-text-green uppercase">
                AI Provider Authentication Hub
              </h2>
              <p className="text-[9px] text-tactical-muted uppercase">Secure environment parameters</p>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-5 text-xs">
            {/* Gemini Config */}
            <div className="space-y-2 border border-tactical-border/10 p-4 rounded bg-[#010302]">
              <div className="flex justify-between items-center">
                <span className="font-bold text-tactical-bright uppercase tracking-wider">Google Gemini API</span>
                {providerStatus?.gemini_connected ? (
                  <span className="text-[8px] px-2 py-0.5 border border-tactical-green bg-tactical-green/10 text-tactical-green rounded flex items-center space-x-1 font-bold">
                    <Check size={8} /> <span>ACTIVE</span>
                  </span>
                ) : (
                  <span className="text-[8px] px-2 py-0.5 border border-tactical-border/30 bg-black/40 text-tactical-muted rounded flex items-center space-x-1">
                    <X size={8} /> <span>NOT CONFIGURED</span>
                  </span>
                )}
              </div>
              <p className="text-[9px] text-tactical-muted">Used as the primary language explainer for multimodal scene summarizations and reports.</p>
              
              <div className="space-y-1">
                <label className="text-[9px] text-tactical-muted tracking-wider block uppercase">Gemini API Key</label>
                <div className="flex space-x-2">
                  <input
                    type="password"
                    value={geminiKey}
                    onChange={(e) => setGeminiKey(e.target.value)}
                    placeholder="AIzaSy..."
                    className="flex-1 bg-black border border-tactical-border/20 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-tactical-bright placeholder-tactical-muted/40 font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleTestGemini}
                    disabled={testingGemini || !geminiKey}
                    className="px-3 py-1.5 border border-tactical-bright/35 hover:border-tactical-bright bg-tactical-bright/5 hover:bg-tactical-bright/15 text-tactical-green rounded uppercase font-bold text-[10px] transition-all disabled:opacity-40"
                  >
                    {testingGemini ? 'Testing...' : 'Test Connection'}
                  </button>
                </div>
              </div>

              {geminiTestResult === 'success' && (
                <div className="text-[10px] text-tactical-green font-bold flex items-center space-x-1 mt-1">
                  <Check size={12} /> <span>✓ Connected</span>
                </div>
              )}
              {geminiTestResult === 'failed' && (
                <div className="text-[10px] text-tactical-red font-bold flex items-center space-x-1 mt-1">
                  <X size={12} /> <span>✗ Invalid API Key</span>
                </div>
              )}
            </div>

            {/* Roboflow Config */}
            <div className="space-y-2 border border-tactical-border/10 p-4 rounded bg-[#010302]">
              <div className="flex justify-between items-center">
                <span className="font-bold text-tactical-bright uppercase tracking-wider">Roboflow Inference API</span>
                {providerStatus?.roboflow_connected ? (
                  <span className="text-[8px] px-2 py-0.5 border border-tactical-green bg-tactical-green/10 text-tactical-green rounded flex items-center space-x-1 font-bold">
                    <Check size={8} /> <span>ACTIVE</span>
                  </span>
                ) : (
                  <span className="text-[8px] px-2 py-0.5 border border-tactical-border/30 bg-black/40 text-tactical-muted rounded flex items-center space-x-1">
                    <X size={8} /> <span>NOT CONFIGURED</span>
                  </span>
                )}
              </div>
              <p className="text-[9px] text-tactical-muted">Used for custom object detection. System will automatically fallback to local ONNX model if offline or missing.</p>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[9px] text-tactical-muted tracking-wider block uppercase">Roboflow Private API Key</label>
                  <input
                    type="password"
                    value={roboflowKey}
                    onChange={(e) => setRoboflowKey(e.target.value)}
                    placeholder="Private API Key..."
                    className="w-full bg-black border border-tactical-border/20 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-tactical-bright placeholder-tactical-muted/40 font-mono"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[9px] text-tactical-muted tracking-wider block uppercase">Project Name</label>
                    <input
                      type="text"
                      value={project}
                      onChange={(e) => setProject(e.target.value)}
                      placeholder="battlefield-vehicles"
                      className="w-full bg-black border border-tactical-border/20 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-tactical-bright placeholder-tactical-muted/40 font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] text-tactical-muted tracking-wider block uppercase">Model Version</label>
                    <input
                      type="text"
                      value={version}
                      onChange={(e) => setVersion(e.target.value)}
                      placeholder="1"
                      className="w-full bg-black border border-tactical-border/20 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-tactical-bright placeholder-tactical-muted/40 font-mono"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={handleTestRoboflow}
                    disabled={testingRoboflow || !roboflowKey || !project}
                    className="px-3 py-1.5 border border-tactical-bright/35 hover:border-tactical-bright bg-tactical-bright/5 hover:bg-tactical-bright/15 text-tactical-green rounded uppercase font-bold text-[10px] transition-all disabled:opacity-40"
                  >
                    {testingRoboflow ? 'Testing...' : 'Test Connection'}
                  </button>
                </div>
              </div>

              {roboflowTestResult === 'success' && (
                <div className="text-[10px] text-tactical-green font-bold flex items-center space-x-1 mt-1">
                  <Check size={12} /> <span>✓ Connected</span>
                </div>
              )}
              {roboflowTestResult === 'failed' && (
                <div className="text-[10px] text-tactical-red font-bold flex items-center space-x-1 mt-1">
                  <X size={12} /> <span>✗ Invalid API Key</span>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-between border-t border-tactical-border/15 pt-4">
              <span className="text-[9px] text-tactical-muted uppercase">
                {saveStatus ? (
                  <span className="text-tactical-green font-bold tracking-widest">{saveStatus}</span>
                ) : (
                  'Values stored locally in backend/.env'
                )}
              </span>
              <button
                type="submit"
                className="px-5 py-2 border border-tactical-bright bg-tactical-bright/10 text-tactical-green rounded uppercase font-bold hover:bg-tactical-bright/25 transition-all text-[10px] tracking-wider"
              >
                Save Configuration
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Right Column: AI Status Panel */}
      <div className="space-y-6">
        <div className="glass-panel rounded-lg p-5 border-tactical-bright/20 flex flex-col space-y-4">
          <div className="flex justify-between items-center border-b border-tactical-bright/20 pb-3 mb-2">
            <div className="flex items-center space-x-2">
              <Brain className="text-tactical-bright shrink-0" size={18} />
              <h2 className="font-bold text-sm tracking-widest text-tactical-bright uppercase">
                AI Engine status
              </h2>
            </div>
            <button
              onClick={handleRefresh}
              className="p-1 border border-tactical-border/20 hover:border-tactical-bright text-tactical-muted hover:text-white rounded transition-all"
              title="Refresh Engine Status"
            >
              <RefreshCw size={12} className={isRefreshing ? 'animate-spin' : ''} />
            </button>
          </div>

          <div className="space-y-4 text-xs">
            {/* Local Detector */}
            <div className="flex justify-between items-center border-b border-tactical-border/10 pb-2">
              <div className="space-y-0.5">
                <span className="font-bold text-white block uppercase tracking-wider text-[10px]">Local ONNX Detector</span>
                <span className="text-[8px] text-tactical-muted uppercase">Generic YOLOv8n Network</span>
              </div>
              <span className={`px-2 py-0.5 border rounded text-[9px] font-bold ${
                providerStatus?.local_detector_loaded 
                  ? 'border-tactical-green bg-tactical-green/10 text-tactical-green' 
                  : 'border-tactical-red bg-tactical-red/10 text-tactical-red animate-pulse'
              }`}>
                {providerStatus?.local_detector_loaded ? 'LOADED' : 'NOT LOADED'}
              </span>
            </div>

            {/* Roboflow Status */}
            <div className="flex justify-between items-center border-b border-tactical-border/10 pb-2">
              <div className="space-y-0.5">
                <span className="font-bold text-white block uppercase tracking-wider text-[10px]">Roboflow Cloud Model</span>
                <span className="text-[8px] text-tactical-muted uppercase">Custom Workspace Endpoint</span>
              </div>
              <span className={`px-2 py-0.5 border rounded text-[9px] font-bold ${
                providerStatus?.roboflow_connected 
                  ? 'border-tactical-green bg-tactical-green/10 text-tactical-green' 
                  : 'border-tactical-border/30 bg-black/40 text-tactical-muted'
              }`}>
                {providerStatus?.roboflow_connected ? 'CONNECTED' : 'DISCONNECTED'}
              </span>
            </div>

            {/* Gemini Status */}
            <div className="flex justify-between items-center border-b border-tactical-border/10 pb-2">
              <div className="space-y-0.5">
                <span className="font-bold text-white block uppercase tracking-wider text-[10px]">Google Gemini LLM</span>
                <span className="text-[8px] text-tactical-muted uppercase">Multimodal Report Summaries</span>
              </div>
              <span className={`px-2 py-0.5 border rounded text-[9px] font-bold ${
                providerStatus?.gemini_connected 
                  ? 'border-tactical-green bg-tactical-green/10 text-tactical-green' 
                  : 'border-tactical-border/30 bg-black/40 text-tactical-muted'
              }`}>
                {providerStatus?.gemini_connected ? 'CONNECTED' : 'DISCONNECTED'}
              </span>
            </div>

            {/* Active Detection Engine */}
            <div className="flex justify-between items-center border-b border-tactical-border/10 pb-2">
              <div className="space-y-0.5">
                <span className="font-bold text-white block uppercase tracking-wider text-[10px]">Active Detection Engine</span>
                <span className="text-[8px] text-tactical-muted uppercase">Active file/frame processing</span>
              </div>
              <span className="text-tactical-green font-bold flex items-center space-x-1 text-[10px] uppercase">
                <Cpu size={12} className="text-tactical-green" /> <span>{providerStatus?.active_detector || 'Local Detector'}</span>
              </span>
            </div>

            {/* Active Explanation Engine */}
            <div className="flex justify-between items-center pb-2">
              <div className="space-y-0.5">
                <span className="font-bold text-white block uppercase tracking-wider text-[10px]">Active Explainer Engine</span>
                <span className="text-[8px] text-tactical-muted uppercase">Generative report summaries</span>
              </div>
              <span className="text-tactical-green font-bold flex items-center space-x-1 text-[10px] uppercase">
                <Brain size={12} className="text-tactical-green" /> <span>{providerStatus?.explanation_engine || 'Local Explainer'}</span>
              </span>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};
