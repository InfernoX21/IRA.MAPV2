import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { 
  FileText, 
  Sparkles, 
  Download, 
  Loader2, 
  Settings, 
  HelpCircle, 
  CheckCircle,
  Clock
} from "lucide-react";
import { GISLayer, Project } from "../types";

interface ReportPanelProps {
  layers: GISLayer[];
  activeProject: Project;
}

export default function ReportPanel({ layers, activeProject }: ReportPanelProps) {
  const [reportText, setReportText] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [criteria, setCriteria] = useState(
    "Mitigating Urban Heat Island, evaluating schools inside flood vulnerability buffers, and planning new EV charging zones."
  );
  const [statusMessage, setStatusMessage] = useState("");

  const handleGenerateReport = async () => {
    setLoading(true);
    setReportText(null);
    setStatusMessage("Collating spatial layers...");

    const messages = [
      "Collating spatial layers...",
      "Analyzing multi-criteria raster overlays...",
      "Requesting Gemini 3.5 Flash report generation...",
      "Structuring sustainability risk indices...",
      "Polishing executive insights..."
    ];

    let msgIndex = 0;
    const interval = setInterval(() => {
      if (msgIndex < messages.length - 1) {
        msgIndex++;
        setStatusMessage(messages[msgIndex]);
      }
    }, 1800);

    try {
      const activeLayers = layers.filter((l) => l.visible);
      const response = await fetch("/api/gemini/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `${activeProject.name} Resilience Analysis`,
          regionName: activeProject.regionName,
          layers: activeLayers,
          criteria: criteria,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate report on the server.");
      }

      const data = await response.json();
      setReportText(data.report);
    } catch (err: any) {
      console.error(err);
      setReportText(`⚠️ Error: ${err.message || "Could not generate report. Ensure GEMINI_API_KEY is configured."}`);
    } finally {
      clearInterval(interval);
      setLoading(false);
    }
  };

  const handleDownloadReport = () => {
    if (!reportText) return;
    const blob = new Blob([reportText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${activeProject.name.toLowerCase().replace(/\s+/g, "_")}_report.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] border border-white/10 rounded-2xl bg-[#0d1117]/80 backdrop-blur-xl overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.6)]">
      {/* Header */}
      <div className="p-3.5 bg-[#090d14]/90 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
            <FileText className="w-4 h-4 text-indigo-400 animate-pulse" />
          </div>
          <div>
            <h3 className="text-xs font-black text-white font-display uppercase tracking-wider">Executive Report Compiler</h3>
            <p className="text-[10px] text-slate-500 font-mono font-bold uppercase tracking-wider">MULTI-CRITERIA OVERLAY ANALYSIS</p>
          </div>
        </div>
      </div>

      {/* Main Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-white/5">
        {/* Settings / Configuration */}
        {!reportText && !loading && (
          <div className="space-y-4 max-w-xl mx-auto py-4">
            <div className="p-4 rounded-2xl bg-[#131a22]/60 border border-white/10 space-y-4 shadow-md">
              <h4 className="text-xs font-black text-slate-200 flex items-center gap-2 font-mono uppercase tracking-wider">
                <Settings className="w-4 h-4 text-indigo-400" />
                REPORT MATRIX SETTINGS
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                The AI Compiler synthesizes active weights and spatial constraints (<strong className="text-emerald-400">{layers.filter(l => l.visible).length} active layers</strong>) for the target region: <strong className="text-white font-semibold">{activeProject.regionName}</strong>.
              </p>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest font-mono">Analysis Scope / Guidelines</label>
                <textarea
                  value={criteria}
                  onChange={(e) => setCriteria(e.target.value)}
                  placeholder="Identify key requirements for the automated geospatial reasoning engine..."
                  className="w-full h-24 bg-[#05070a] border border-white/10 rounded-xl p-3 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-inner font-sans leading-relaxed"
                />
              </div>

              <button
                onClick={handleGenerateReport}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs transition-all duration-200 flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-600/15 cursor-pointer uppercase tracking-wider"
              >
                <Sparkles className="w-4 h-4" />
                Compile Feasibility Report
              </button>
            </div>
          </div>
        )}

        {/* Loading Indicator */}
        {loading && (
          <div className="h-full flex flex-col items-center justify-center space-y-4 py-20">
            <div className="relative">
              <Loader2 className="w-12 h-12 text-indigo-400 animate-spin" />
              <div className="absolute inset-0 bg-indigo-500/10 rounded-full filter blur-xl animate-pulse" />
            </div>
            <div className="text-center">
              <p className="text-xs font-black text-white font-mono uppercase tracking-widest">Compiling Geospatial Intel</p>
              <p className="text-[10px] text-slate-400 mt-1.5 flex items-center justify-center gap-1.5 font-mono">
                <Clock className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
                {statusMessage}
              </p>
            </div>
          </div>
        )}

        {/* Generated Report Display */}
        {reportText && (
          <div className="space-y-4 max-w-3xl mx-auto">
            {/* Control buttons */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#131a22]/80 p-3.5 rounded-2xl border border-white/10 shadow-md">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-xs font-black text-slate-200 font-mono uppercase tracking-wider">Report Compiled successfully</span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setReportText(null);
                  }}
                  className="px-3.5 py-1.5 text-xs bg-[#05070a] hover:bg-white/5 text-slate-400 hover:text-white rounded-xl border border-white/10 transition-all cursor-pointer font-bold font-sans"
                >
                  Configure New
                </button>
                <button
                  onClick={handleDownloadReport}
                  className="px-3.5 py-1.5 text-xs bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-md hover:shadow-indigo-600/15"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download (.md)
                </button>
              </div>
            </div>

            {/* Markdown view container */}
            <div className="p-5 bg-[#131a22]/30 border border-white/10 rounded-2xl leading-relaxed text-slate-300 text-xs shadow-lg space-y-4 select-text max-h-[calc(100vh-320px)] overflow-y-auto scrollbar-thin">
              <div className="markdown-body prose prose-invert font-sans max-w-none text-slate-300 [&>table]:w-full [&>table]:border-collapse [&>table]:my-4 [&>table]:text-[11px] [&>table]:font-mono [&>table_th]:bg-[#0d1117] [&>table_th]:border [&>table_th]:border-white/10 [&>table_th]:p-2 [&>table_td]:border [&>table_td]:border-white/10 [&>table_td]:p-2 [&>ul]:list-disc [&>ul]:pl-5 [&>ul]:space-y-1 [&>h3]:text-sm [&>h3]:font-black [&>h3]:text-indigo-300 [&>h3]:mt-4 [&>h3]:mb-2 [&>h1]:text-base [&>h1]:font-black [&>h1]:text-white [&>h1]:border-b [&>h1]:border-white/10 [&>h1]:pb-1">
                <ReactMarkdown>{reportText}</ReactMarkdown>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
