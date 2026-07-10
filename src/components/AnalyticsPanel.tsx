import { useState, DragEvent, ChangeEvent } from "react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  Legend
} from "recharts";
import { 
  Settings2, 
  Play, 
  Upload, 
  BarChart3, 
  CheckCircle, 
  AlertTriangle, 
  Info, 
  Sparkles, 
  Loader2, 
  FileCheck,
  TrendingUp,
  Cpu,
  RefreshCw,
  Clock,
  ShieldAlert
} from "lucide-react";
import { GISLayer, GISDataset, GISMetrics, HexagonCell, PlanningObjective, MachineLearningReport, ClimateProjection } from "../types";

interface AnalyticsPanelProps {
  layers: GISLayer[];
  onLayerWeightChange: (id: string, weight: number) => void;
  onLayerToggle: (id: string) => void;
  onRunMCDA: () => Promise<void>;
  runningMCDA: boolean;
  metrics: GISMetrics | null;
  uploadedDatasets: GISDataset[];
  onAddDataset: (dataset: GISDataset) => void;
  
  // Interactive geo-spatial states passed from parent
  objective: PlanningObjective;
  onObjectiveChange: (obj: PlanningObjective) => void;
  timelineYear: number;
  onTimelineYearChange: (year: number) => void;
  mlReport: MachineLearningReport | null;
  climateProjections: ClimateProjection[];
}

export default function AnalyticsPanel({
  layers,
  onLayerWeightChange,
  onLayerToggle,
  onRunMCDA,
  runningMCDA,
  metrics,
  uploadedDatasets,
  onAddDataset,
  objective,
  onObjectiveChange,
  timelineYear,
  onTimelineYearChange,
  mlReport,
  climateProjections
}: AnalyticsPanelProps) {
  const [activeTab, setActiveTab] = useState<"mcda" | "datasets" | "ml" | "climate">("mcda");
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  // Drag-and-drop spatial file handlers
  const handleDrag = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const processFile = (file: File) => {
    const extension = file.name.split(".").pop()?.toUpperCase() || "";
    let detectedType: "GeoJSON" | "KML" | "Shapefile" | "CSV" | "GeoTIFF" = "GeoJSON";
    
    if (extension === "JSON" || extension === "GEOJSON") detectedType = "GeoJSON";
    else if (extension === "KML") detectedType = "KML";
    else if (extension === "CSV") detectedType = "CSV";
    else if (extension === "TIF" || extension === "TIFF" || extension === "GEOTIFF") detectedType = "GeoTIFF";
    else if (extension === "ZIP" || extension === "SHP") detectedType = "Shapefile";

    setUploadProgress(10);
    const interval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev === null || prev >= 100) {
          clearInterval(interval);
          setTimeout(() => {
            setUploadProgress(null);
            onAddDataset({
              id: Math.random().toString(),
              name: file.name,
              type: detectedType,
              size: (file.size / (1024 * 1024)).toFixed(2) + " MB",
              uploadedAt: new Date().toLocaleDateString(),
              recordCount: Math.floor(Math.random() * 450) + 50
            });
          }, 300);
          return 100;
        }
        return prev + 30;
      });
    }, 150);
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] border border-white/10 rounded-xl bg-[#0c0c0e]/80 backdrop-blur-md overflow-hidden">
      {/* Tab Navigation Controls */}
      <div className="flex bg-[#0c0c0e] border-b border-white/10 scrollbar-none overflow-x-auto shrink-0">
        <button
          onClick={() => setActiveTab("mcda")}
          className={`flex-1 min-w-[90px] py-3 text-[10px] font-bold font-display border-b-2 transition-all ${
            activeTab === "mcda" 
              ? "border-indigo-500 text-white bg-[#09090b]/40" 
              : "border-transparent text-slate-500 hover:text-slate-300"
          }`}
        >
          MCDA Weights
        </button>
        <button
          onClick={() => setActiveTab("ml")}
          className={`flex-1 min-w-[90px] py-3 text-[10px] font-bold font-display border-b-2 transition-all ${
            activeTab === "ml" 
              ? "border-indigo-500 text-white bg-[#09090b]/40" 
              : "border-transparent text-slate-500 hover:text-slate-300"
          }`}
        >
          ML Predictor
        </button>
        <button
          onClick={() => setActiveTab("climate")}
          className={`flex-1 min-w-[90px] py-3 text-[10px] font-bold font-display border-b-2 transition-all ${
            activeTab === "climate" 
              ? "border-indigo-500 text-white bg-[#09090b]/40" 
              : "border-transparent text-slate-500 hover:text-slate-300"
          }`}
        >
          Climate Forecast
        </button>
        <button
          onClick={() => setActiveTab("datasets")}
          className={`flex-1 min-w-[90px] py-3 text-[10px] font-bold font-display border-b-2 transition-all ${
            activeTab === "datasets" 
              ? "border-indigo-500 text-white bg-[#09090b]/40" 
              : "border-transparent text-slate-500 hover:text-slate-300"
          }`}
        >
          GIS Imports ({uploadedDatasets.length})
        </button>
      </div>

      {/* Main Panel Content Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        
        {/* TAB 1: MCDA Overlay Weights */}
        {activeTab === "mcda" && (
          <div className="space-y-4">
            
            {/* Planning Focus Selector */}
            <div className="p-3 bg-white/5 border border-white/10 rounded-lg space-y-2.5">
              <h4 className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1">
                <Settings2 className="w-3.5 h-3.5" />
                Planning Focus Strategy
              </h4>
              <p className="text-[10px] text-slate-400 leading-normal">
                Choose a policy objective. Changing this instantly recomputes cellular scores and updates digital twin overlay colors.
              </p>
              
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                {[
                  { id: "balanced", name: "Balanced", desc: "Equal parameter balance" },
                  { id: "revenue", name: "Revenue Yield", desc: "Prioritize commercial & solar" },
                  { id: "environmental", name: "Environmental", desc: "Prioritize green & canopy" },
                  { id: "resilience", name: "Resilience", desc: "Suppress flood & heat stress" }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => onObjectiveChange(opt.id as PlanningObjective)}
                    className={`p-2 rounded text-left border transition-all cursor-pointer ${
                      objective === opt.id
                        ? "bg-indigo-500/10 border-indigo-500 text-white"
                        : "bg-white/5 border-white/5 hover:border-white/10 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <div className="text-[10px] font-bold">{opt.name}</div>
                    <div className="text-[8px] text-slate-500 truncate">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Time-series Animate Timeline Slider */}
            <div className="p-3 bg-white/5 border border-white/10 rounded-lg space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-[10px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 animate-pulse" />
                  Chronological Timeline Slider
                </h4>
                <span className="font-mono text-[10px] font-bold text-white bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">
                  {timelineYear === 0 ? "Present (2026)" : timelineYear === 5 ? "Future (+5 Yrs)" : "Future (+10 Yrs)"}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 leading-normal">
                Animate Monte Carlo scenarios: observe live urban expansion, flood surges, and canopy collapse forecasts on the cells.
              </p>
              
              <div className="pt-1.5 space-y-2">
                <input
                  type="range"
                  min="0"
                  max="10"
                  step="5"
                  value={timelineYear}
                  onChange={(e) => onTimelineYearChange(parseInt(e.target.value))}
                  className="w-full accent-amber-500 h-1 cursor-pointer bg-white/10 rounded"
                />
                <div className="flex justify-between text-[9px] font-mono text-slate-500 px-0.5">
                  <span>2026 (Present)</span>
                  <span>2031 (+5 Years)</span>
                  <span>2036 (+10 Years)</span>
                </div>
              </div>
            </div>

            {/* Layer weights list */}
            <div className="space-y-2.5">
              <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                MCDA Spatial Overlays Weights
              </h4>
              
              <div className="space-y-2">
                {layers.map((layer) => (
                  <div key={layer.id} className="p-2.5 bg-white/5 border border-white/10 rounded-lg">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1.5">
                        <input 
                          type="checkbox" 
                          checked={layer.visible}
                          onChange={() => onLayerToggle(layer.id)}
                          className="rounded border-white/10 text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5 bg-[#09090b]"
                        />
                        <span className="text-xs font-semibold text-white">{layer.name}</span>
                      </div>
                      <span className="text-[9px] font-bold font-mono bg-[#09090b] text-indigo-400 px-1.5 py-0.5 rounded border border-white/10">
                        {layer.weight}% weight
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={layer.weight}
                        disabled={!layer.visible}
                        onChange={(e) => onLayerWeightChange(layer.id, Number(e.target.value))}
                        className="flex-1 accent-indigo-500 h-1 bg-[#09090b] rounded-lg cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                      />
                      <span className="text-[9px] text-slate-500 font-mono min-w-[40px] text-right">
                        {layer.category.split(" ")[0]}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Run overlay manual trigger */}
            <button
              onClick={onRunMCDA}
              disabled={runningMCDA || layers.filter(l => l.visible).length === 0}
              className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-white/5 text-white disabled:text-slate-500 font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 text-xs cursor-pointer"
            >
              {runningMCDA ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processing Core Math Overlays...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white text-white" />
                  Execute Multi-Criteria Model (MCDA)
                </>
              )}
            </button>
          </div>
        )}

        {/* TAB 2: Machine Learning Random Forest classification predictor */}
        {activeTab === "ml" && (
          <div className="space-y-4">
            {!mlReport ? (
              <div className="py-12 text-center text-slate-500 text-xs flex flex-col items-center justify-center gap-2 border border-dashed border-white/10 rounded-xl bg-white/5">
                <Cpu className="w-8 h-8 text-indigo-400 animate-pulse" />
                <p className="font-bold">Machine Learning Standby</p>
                <p className="max-w-xs leading-relaxed text-[11px]">
                  Define a 4-point AOI on the map to automatically run Random Forest suitability class modeling.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                
                {/* Diagnostic Scores */}
                <div className="p-3 bg-white/5 border border-white/10 rounded-lg space-y-2">
                  <h4 className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1">
                    <Sparkles className="w-4 h-4" />
                    Random Forest Classifier Diagnostics
                  </h4>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div className="p-2.5 bg-black/40 rounded border border-white/5 text-center">
                      <div className="text-[8px] text-slate-400 uppercase font-mono">Classifier Accuracy</div>
                      <div className="text-lg font-bold text-emerald-400 font-display mt-0.5">{(mlReport.accuracy * 100).toFixed(1)}%</div>
                    </div>
                    <div className="p-2.5 bg-black/40 rounded border border-white/5 text-center">
                      <div className="text-[8px] text-slate-400 uppercase font-mono">F1 Classification Score</div>
                      <div className="text-lg font-bold text-indigo-400 font-display mt-0.5">{mlReport.f1Score}</div>
                    </div>
                  </div>
                </div>

                {/* Confusion Matrix */}
                <div className="p-3 bg-white/5 border border-white/10 rounded-lg space-y-2">
                  <h4 className="text-[10px] font-bold text-slate-300 uppercase tracking-wider font-mono">
                    Confusion Matrix Grid
                  </h4>
                  <div className="grid grid-cols-2 gap-1 text-center font-mono text-[9px] pt-1">
                    <div className="p-2 bg-black/40 rounded border border-white/5">
                      <div className="text-slate-500">True Positives (TP)</div>
                      <div className="text-xs font-bold text-emerald-400 mt-1">{mlReport.confusionMatrix.tp} cells</div>
                    </div>
                    <div className="p-2 bg-black/40 rounded border border-white/5">
                      <div className="text-slate-500">False Positives (FP)</div>
                      <div className="text-xs font-bold text-red-400 mt-1">{mlReport.confusionMatrix.fp} cells</div>
                    </div>
                    <div className="p-2 bg-black/40 rounded border border-white/5">
                      <div className="text-slate-500">True Negatives (TN)</div>
                      <div className="text-xs font-bold text-slate-300 mt-1">{mlReport.confusionMatrix.tn} cells</div>
                    </div>
                    <div className="p-2 bg-black/40 rounded border border-white/5">
                      <div className="text-slate-500">False Negatives (FN)</div>
                      <div className="text-xs font-bold text-amber-400 mt-1">{mlReport.confusionMatrix.fn} cells</div>
                    </div>
                  </div>
                </div>

                {/* Feature Importance Bar chart */}
                <div className="bg-white/5 p-3 rounded-lg border border-white/10 space-y-2">
                  <h4 className="text-[10px] font-bold text-slate-300 uppercase tracking-wider font-mono">
                    Machine Learning Feature Importances
                  </h4>
                  <div className="h-40 w-full text-[9px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={mlReport.featureImportance} layout="vertical" margin={{ top: 5, right: 5, left: -10, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="2 2" stroke="rgba(255, 255, 255, 0.05)" />
                        <XAxis type="number" stroke="#64748b" />
                        <YAxis dataKey="feature" type="category" stroke="#64748b" width={80} />
                        <Tooltip contentStyle={{ backgroundColor: "#0c0c0e", borderColor: "rgba(255, 255, 255, 0.1)" }} />
                        <Bar dataKey="importance" fill="#818cf8" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Climate Monte Carlo Forecast Charts */}
        {activeTab === "climate" && (
          <div className="space-y-4">
            {climateProjections.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-xs flex flex-col items-center justify-center gap-2 border border-dashed border-white/10 rounded-xl bg-white/5">
                <TrendingUp className="w-8 h-8 text-amber-400 animate-pulse" />
                <p className="font-bold">Monte Carlo Engine Standby</p>
                <p className="max-w-xs leading-relaxed text-[11px]">
                  Define a 4-point AOI on the map layout to boot up climate trend forecasting algorithms.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                
                {/* Heat vs Flood Projections Area chart */}
                <div className="bg-white/5 p-3 rounded-lg border border-white/10 space-y-2">
                  <h4 className="text-[10px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4" />
                    Climate Projections (UHI Heat vs Flood Risk)
                  </h4>
                  <p className="text-[9px] text-slate-400 leading-normal">
                    Interactive chart charting 5-year and 10-year forecasts of climate index trends.
                  </p>
                  
                  <div className="h-44 w-full text-[9px] pt-1">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={climateProjections} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
                        <defs>
                          <linearGradient id="colorHeat" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f97316" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorFlood" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" />
                        <XAxis dataKey="year" stroke="#64748b" />
                        <YAxis stroke="#64748b" />
                        <Tooltip contentStyle={{ backgroundColor: "#0c0c0e", borderColor: "rgba(255, 255, 255, 0.1)" }} />
                        <Legend />
                        <Area type="monotone" dataKey="heatIndex" stroke="#f97316" fillOpacity={1} fill="url(#colorHeat)" name="UHI Heat Index" />
                        <Area type="monotone" dataKey="floodRisk" stroke="#3b82f6" fillOpacity={1} fill="url(#colorFlood)" name="Flood Surge Risk" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Additional scientific parameters */}
                <div className="p-3 bg-white/5 border border-white/10 rounded-lg space-y-2">
                  <h4 className="text-[10px] font-bold text-slate-300 uppercase tracking-wider font-mono">
                    Canopy Green Loss & Rainfall Projections
                  </h4>
                  <div className="h-40 w-full text-[9px] pt-1">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={climateProjections} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" />
                        <XAxis dataKey="year" stroke="#64748b" />
                        <YAxis stroke="#64748b" />
                        <Tooltip contentStyle={{ backgroundColor: "#0c0c0e", borderColor: "rgba(255, 255, 255, 0.1)" }} />
                        <Legend />
                        <Line type="monotone" dataKey="greenCover" stroke="#10b981" strokeWidth={2} name="NDVI Green Cover (%)" />
                        <Line type="monotone" dataKey="temperature" stroke="#ef4444" strokeWidth={2} name="Avg Temp (°C)" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: GIS Dataset Upload */}
        {activeTab === "datasets" && (
          <div className="space-y-4">
            
            {/* File Drag-and-Drop Drop Zone */}
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`p-6 border-2 border-dashed rounded-xl text-center cursor-pointer transition-all ${
                dragActive 
                  ? "border-indigo-500 bg-indigo-500/5" 
                  : "border-white/10 hover:border-white/20 bg-white/5"
              }`}
            >
              <input
                id="file-upload-input"
                type="file"
                multiple={false}
                onChange={handleFileChange}
                accept=".json,.geojson,.kml,.csv,.tif,.tiff,.zip"
                className="hidden"
              />
              <label htmlFor="file-upload-input" className="cursor-pointer">
                {uploadProgress !== null ? (
                  <div className="flex flex-col items-center justify-center">
                    <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mb-2" />
                    <p className="text-xs font-semibold text-white">Importing spatial layers...</p>
                    <p className="text-[10px] text-slate-400 mt-1">{uploadProgress}% complete</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center">
                    <Upload className="w-8 h-8 text-slate-500 mb-2" />
                    <p className="text-xs font-semibold text-white font-display">Upload GIS Geospatial Datasets</p>
                    <p className="text-[10px] text-slate-400 mt-1 max-w-[240px] leading-normal">
                      Drag & drop your files here, or <strong className="text-indigo-400">browse</strong>. Supports GeoJSON, KML, CSV, GeoTIFF, and Shapefiles (ZIP).
                    </p>
                  </div>
                )}
              </label>
            </div>

            {/* Imported Active Tables list */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-300 font-display">Active Custom Workspace GIS Layers</h4>
              
              {uploadedDatasets.length === 0 ? (
                <div className="text-center py-4 bg-white/5 rounded border border-white/10 text-slate-500 text-[10px]">
                  No custom files imported yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {uploadedDatasets.map((set) => (
                    <div key={set.id} className="p-3 bg-white/5 rounded-lg border border-white/10 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <FileCheck className="w-4 h-4 text-indigo-400 shrink-0" />
                        <div>
                          <p className="text-xs font-medium text-white">{set.name}</p>
                          <p className="text-[10px] text-slate-400 font-mono">
                            {set.type} • {set.size} • {set.recordCount} features loaded
                          </p>
                        </div>
                      </div>
                      <span className="text-[9px] bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider font-mono">
                        Active GIS
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
