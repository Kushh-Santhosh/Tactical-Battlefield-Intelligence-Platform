import React, { createContext, useContext, useState, useEffect, useRef } from 'react';

export interface SensorData {
  sensor_name: string;
  is_simulated: boolean;
  status: string;
  readings: Record<string, any>;
}

export interface DetectedObject {
  tracking_id: number;
  vehicle_type: string;
  confidence: number;
  bbox: [number, number, number, number]; // [x_min, y_min, x_max, y_max]
  orientation: string;
  heading: number;
  speed: number;
  distance: number;
  tracking_duration: number;
  last_seen: string;
  status: string;
  explainability: string[];
  sensor_telemetry: Record<string, any>;
}

export interface PerformanceStats {
  fps: number;
  latency_ms: number;
  cpu_usage_pct: number;
  gpu_usage_pct: number;
  ram_usage_gb: number;
  system_health: string;
  uptime_seconds: number;
  active_model?: string;
  active_detector?: string;
  detection_throughput_items_sec?: number;
}

export interface EventLog {
  id: number;
  timestamp: string;
  event_type: string;
  message: string;
  details?: string;
}

interface SystemContextType {
  isInitialized: boolean;
  setIsInitialized: (val: boolean) => void;
  isDemoMode: boolean;
  setDemoMode: (val: boolean) => void;
  detections: DetectedObject[];
  sensors: Record<string, SensorData>;
  performance: PerformanceStats;
  events: EventLog[];
  settings: {
    threshold: number;
    sensitivity: number;
    theme: string;
    layout: string;
  };
  selectedTrackId: number | null;
  setSelectedTrackId: (id: number | null) => void;
  updateSettings: (th: number, sens: number, theme: string, layout: string) => Promise<void>;
  triggerDemoMode: () => Promise<void>;
  uploadMedia: (file: File, type: 'image' | 'video') => Promise<void>;
  downloadReport: (format: 'pdf' | 'csv' | 'json') => void;
  
  // Playback / Replay Mode
  playbackMode: boolean;
  setPlaybackMode: (val: boolean) => void;
  replayHistory: Array<{
    timestamp: string;
    detections: DetectedObject[];
    performance: PerformanceStats;
    sensors: Record<string, SensorData>;
  }>;
  clearReplayHistory: () => void;
  replayIndex: number;
  setReplayIndex: React.Dispatch<React.SetStateAction<number>>;
  
  webcamActive: boolean;
  setWebcamActive: (val: boolean) => void;
  error: string | null;
  addSystemEvent: (type: string, msg: string, details?: string) => Promise<void>;
  weather: string;
  updateWeather: (weather: string) => Promise<void>;
  sendWebcamFrame: (blob: Blob) => Promise<void>;

  // AI Provider features
  isUploading: boolean;
  geminiAnalysis: string | null;
  setGeminiAnalysis: (val: string | null) => void;
  providerStatus: {
    local_detector_loaded: boolean;
    gemini_connected: boolean;
    roboflow_connected: boolean;
    active_detector: string;
    explanation_engine: string;
    roboflow_project: string;
    roboflow_version: string;
  } | null;
  fetchProviderStatus: () => Promise<void>;
  saveProviderKeys: (geminiKey: string, roboflowKey: string, project: string, version: string) => Promise<boolean>;
  testGeminiKey: (key: string) => Promise<boolean>;
  testRoboflowKey: (key: string, project: string, version: string) => Promise<boolean>;
}

const SystemContext = createContext<SystemContextType | undefined>(undefined);

export const SystemProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [isDemoMode, setDemoMode] = useState(false);
  const [detections, setDetections] = useState<DetectedObject[]>([]);
  const [sensors, setSensors] = useState<Record<string, SensorData>>({});
  const [performance, setPerformance] = useState<PerformanceStats>({
    fps: 0,
    latency_ms: 0,
    cpu_usage_pct: 0,
    gpu_usage_pct: 0,
    ram_usage_gb: 0,
    system_health: 'OFFLINE',
    uptime_seconds: 0,
  });
  const [events, setEvents] = useState<EventLog[]>([]);
  const [selectedTrackId, setSelectedTrackId] = useState<number | null>(null);
  const [settings, setSettings] = useState({
    threshold: 0.5,
    sensitivity: 0.6,
    theme: 'tactical-green',
    layout: 'grid-standard',
  });
  const [webcamActive, setWebcamActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [weather, setWeather] = useState<string>('Clear');

  // AI Provider states
  const [isUploading, setIsUploading] = useState(false);
  const [geminiAnalysis, setGeminiAnalysis] = useState<string | null>(null);
  const [providerStatus, setProviderStatus] = useState<any>(null);

  // Playback Mode states
  const [playbackMode, setPlaybackMode] = useState(false);
  const [replayHistory, setReplayHistory] = useState<any[]>([]);
  const [replayIndex, setReplayIndex] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<any>(null);
  const pollingIntervalRef = useRef<any>(null);

  const fetchBaseUrl = import.meta.env.PROD ? '' : 'http://localhost:8000';

  // Load Settings, Events and Provider status initially
  useEffect(() => {
    fetchSettings();
    fetchEvents();
    fetchProviderStatus();
  }, []);

  const fetchProviderStatus = async () => {
    try {
      const res = await fetch(`${fetchBaseUrl}/api/v1/providers/status`);
      if (res.ok) {
        const data = await res.json();
        setProviderStatus(data);
      }
    } catch (e) {
      console.warn("Could not fetch remote provider status.");
    }
  };

  const saveProviderKeys = async (geminiKey: string, roboflowKey: string, project: string, version: string) => {
    try {
      const res = await fetch(`${fetchBaseUrl}/api/v1/providers/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gemini_key: geminiKey,
          roboflow_key: roboflowKey,
          roboflow_project: project,
          roboflow_version: version
        })
      });
      if (res.ok) {
        await addSystemEvent("SYSTEM", "AI Provider credentials updated", "Secured in local .env configuration");
        fetchProviderStatus();
        return true;
      }
      return false;
    } catch (e) {
      console.error(e);
      return false;
    }
  };

  const testGeminiKey = async (key: string) => {
    console.log("[DEBUG FRONTEND] Gemini request: sending verification challenge...");
    try {
      const res = await fetch(`${fetchBaseUrl}/api/v1/providers/test/gemini`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ api_key: key })
      });
      console.log("[DEBUG FRONTEND] Gemini response received. Status:", res.status);
      if (res.ok) {
        const data = await res.json();
        return data.success;
      }
      return false;
    } catch (e) {
      console.error(e);
      return false;
    }
  };

  const testRoboflowKey = async (key: string, project: string, version: string) => {
    console.log("[DEBUG FRONTEND] Roboflow request: sending verification challenge...");
    try {
      const res = await fetch(`${fetchBaseUrl}/api/v1/providers/test/roboflow`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ api_key: key, project, version })
      });
      console.log("[DEBUG FRONTEND] Roboflow response received. Status:", res.status);
      if (res.ok) {
        const data = await res.json();
        return data.success;
      }
      return false;
    } catch (e) {
      console.error(e);
      return false;
    }
  };

  const fetchSettings = async () => {
    try {
      const res = await fetch(`${fetchBaseUrl}/api/v1/settings`);
      if (res.ok) {
        const data = await res.json();
        setSettings(data);
      }
    } catch (e) {
      console.warn("Could not fetch remote settings, using local defaults.");
    }
  };

  const fetchEvents = async () => {
    try {
      const res = await fetch(`${fetchBaseUrl}/api/v1/events`);
      if (res.ok) {
        const data = await res.json();
        setEvents(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Add system event helper
  const addSystemEvent = async (type: string, msg: string, details?: string) => {
    try {
      const res = await fetch(`${fetchBaseUrl}/api/v1/events?event_type=${encodeURIComponent(type)}&message=${encodeURIComponent(msg)}` + (details ? `&details=${encodeURIComponent(details)}` : ''), {
        method: 'POST'
      });
      if (res.ok) {
        fetchEvents();
      }
    } catch (e) {
      // Local fallback if server offline
      const mockEvt: EventLog = {
        id: Date.now(),
        timestamp: new Date().toISOString(),
        event_type: type,
        message: msg,
        details: details
      };
      setEvents(prev => [mockEvt, ...prev].slice(0, 50));
    }
  };

  // Establish live updates via WebSocket or HTTP polling
  useEffect(() => {
    if (!isInitialized) return;

    const connectWebSocket = () => {
      // Clear any active polling
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }

      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = import.meta.env.PROD 
        ? `${wsProtocol}//${window.location.host}/api/v1/telemetry/ws`
        : `ws://localhost:8000/api/v1/telemetry/ws`;

      console.log(`Connecting to tactical socket: ${wsUrl}`);
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setError(null);
        // Send initial threshold calibration
        ws.send(JSON.stringify({ 
          threshold: settings.threshold, 
          sensitivity: settings.sensitivity 
        }));
      };

      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        handleTelemetryUpdate(data);
      };

      ws.onerror = (e) => {
        console.error("Tactical WebSocket encountered an error:", e);
      };

      ws.onclose = () => {
        console.warn("WebSocket closed. Attempting reconnect / polling fallback...");
        // Reconnect after 3s
        reconnectTimeoutRef.current = setTimeout(() => {
          connectWebSocket();
        }, 3000);

        // Immediately start polling fallback in case WS fails long-term
        startPollingFallback();
      };
    };

    const startPollingFallback = () => {
      if (pollingIntervalRef.current) return;
      console.log("Activating fallback polling mode...");
      pollingIntervalRef.current = setInterval(async () => {
        try {
          const res = await fetch(`${fetchBaseUrl}/api/v1/telemetry`);
          if (res.ok) {
            const data = await res.json();
            handleTelemetryUpdate(data);
          }
        } catch (e) {
          console.error("Polling fallback failed to reach API:", e);
        }
      }, 500);
    };

    connectWebSocket();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, [isInitialized, settings.threshold, settings.sensitivity]);

  // Handle telemetry frames
  const handleTelemetryUpdate = (data: any) => {
    if (playbackMode) return; // Freeze live telemetry when reviewing playback history

    setDetections(data.detections || []);
    setSensors(data.sensors || {});
    setPerformance(data.performance || {});
    if (data.weather) {
      setWeather(data.weather);
    }

    // Save history for frame-by-frame replay mode (buffer size 150 frames)
    setReplayHistory(prev => {
      const updated = [...prev, {
        timestamp: data.timestamp,
        detections: data.detections || [],
        sensors: data.sensors || {},
        performance: data.performance || {},
        weather: data.weather || 'Clear'
      }];
      if (updated.length > 150) {
        return updated.slice(updated.length - 150);
      }
      return updated;
    });
  };

  // Sync replay index frames to state
  useEffect(() => {
    if (playbackMode && replayHistory[replayIndex]) {
      const frame = replayHistory[replayIndex];
      setDetections(frame.detections || []);
      setSensors(frame.sensors || {});
      setPerformance(frame.performance || {});
      if (frame.weather) {
        setWeather(frame.weather);
      }
    }
  }, [playbackMode, replayIndex, replayHistory]);

  const updateSettings = async (th: number, sens: number, theme: string, layout: string) => {
    try {
      setSettings({ threshold: th, sensitivity: sens, theme, layout });
      
      // Update running socket params if connected
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ threshold: th, sensitivity: sens }));
      }
      
      const res = await fetch(`${fetchBaseUrl}/api/v1/settings?threshold=${th}&sensitivity=${sens}&theme=${encodeURIComponent(theme)}&layout=${encodeURIComponent(layout)}`, {
        method: 'POST'
      });
      if (!res.ok) throw new Error("Could not persist configuration.");
      
      fetchSettings();
    } catch (e: any) {
      console.warn("Settings saved locally, server sync failed: " + e.message);
    }
  };

  const triggerDemoMode = async () => {
    try {
      setDemoMode(true);
      await fetch(`${fetchBaseUrl}/api/v1/demo/trigger`, { method: 'POST' });
      await addSystemEvent("SYSTEM", "Simulated Battlefield Demo Initiated", "Tactical targets generated on vector grid.");
      fetchEvents();
    } catch (e) {
      console.error(e);
    }
  };

  const uploadMedia = async (file: File, type: 'image' | 'video') => {
    setIsUploading(true);
    setError(null);
    setGeminiAnalysis(null);
    
    const formData = new FormData();
    formData.append('file', file);
    console.log("FormData created");
    
    const endpoint = '/api/v1/detect/image';
    const requestUrl = `${fetchBaseUrl}${endpoint}`;
    
    console.log("Frontend sends POST request.");
    console.log("POST request URL:", requestUrl);
    
    try {
      await addSystemEvent("SYSTEM", `Uploading target payload (${type})`, `File: ${file.name}`);
      const res = await fetch(requestUrl, {
        method: 'POST',
        body: formData
      });
      
      console.log("HTTP status:", res.status);
      
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        const errMsg = errorData.detail || "Failed to process payload.";
        throw new Error(errMsg);
      }
      
      const data = await res.json();
      console.log("Response JSON:", data);
      
      if (data.detections) {
        setDetections(data.detections);
        if (data.analysis) {
          setGeminiAnalysis(data.analysis);
        }
        await addSystemEvent("DETECTION", `Target categorization completed`, `Identified ${data.detections.length} vehicles.`);
      }
      fetchEvents();
      fetchProviderStatus();
    } catch (e: any) {
      setError(`Unable to process uploaded image. (${e.message})`);
      await addSystemEvent("ALERT", `Payload ingest failure`, e.message);
    } finally {
      setIsUploading(false);
    }
  };

  const sendWebcamFrame = async (blob: Blob) => {
    const formData = new FormData();
    formData.append('file', blob, 'webcam_frame.jpg');
    
    console.log("[DEBUG] Webcam frame capture: posting frame to backend. Size:", blob.size);
    
    try {
      const res = await fetch(`${fetchBaseUrl}/api/v1/detect/frame`, {
        method: 'POST',
        body: formData
      });
      
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        const errMsg = errorData.detail || "Failed to process webcam frame.";
        console.error("[DEBUG] Webcam frame request failed:", errMsg);
        throw new Error(errMsg);
      }
      
      const data = await res.json();
      console.log("[DEBUG] Live webcam detections received:", data.detections);
      
      if (data.detections) {
        setDetections(data.detections);
      }
    } catch (e: any) {
      console.error("[DEBUG] Webcam execution error:", e.message);
      setError(e.message);
      setWebcamActive(false);
      await addSystemEvent("ALERT", "Webcam stream stopped", e.message);
    }
  };

  const downloadReport = (format: 'pdf' | 'csv' | 'json') => {
    console.log("[DEBUG] Export request: initiating report download...", { format });
    const url = `${fetchBaseUrl}/api/v1/reports/download?format=${format}`;
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `battlefield_report.${format === 'pdf' ? 'pdf' : format === 'csv' ? 'csv' : 'json'}`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addSystemEvent("SYSTEM", `Exported data report in ${format.toUpperCase()} format.`);
  };

  const updateWeather = async (cond: string) => {
    try {
      const res = await fetch(`${fetchBaseUrl}/api/v1/weather?condition=${encodeURIComponent(cond)}`, {
        method: 'POST'
      });
      if (res.ok) {
        setWeather(cond);
        fetchEvents();
      }
    } catch (e) {
      console.error("Could not update weather state: ", e);
      setWeather(cond);
    }
  };

  const clearReplayHistory = () => {
    setReplayHistory([]);
    setReplayIndex(0);
  };

  return (
    <SystemContext.Provider value={{
      isInitialized,
      setIsInitialized,
      isDemoMode,
      setDemoMode,
      detections,
      sensors,
      performance,
      events,
      settings,
      selectedTrackId,
      setSelectedTrackId,
      updateSettings,
      triggerDemoMode,
      uploadMedia,
      downloadReport,
      playbackMode,
      setPlaybackMode,
      replayHistory,
      clearReplayHistory,
      replayIndex,
      setReplayIndex,
      webcamActive,
      setWebcamActive,
      error,
      addSystemEvent,
      weather,
      updateWeather,
      sendWebcamFrame,
      isUploading,
      geminiAnalysis,
      setGeminiAnalysis,
      providerStatus,
      fetchProviderStatus,
      saveProviderKeys,
      testGeminiKey,
      testRoboflowKey
    }}>
      {children}
    </SystemContext.Provider>
  );
};

export const useSystem = () => {
  const context = useContext(SystemContext);
  if (!context) {
    throw new Error('useSystem must be used within a SystemProvider');
  }
  return context;
};
