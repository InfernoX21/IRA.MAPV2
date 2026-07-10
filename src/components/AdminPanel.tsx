import { useState, FormEvent } from "react";
import { 
  Users, 
  Layers, 
  Terminal, 
  Bell, 
  Plus, 
  CheckCircle, 
  AlertCircle, 
  Info, 
  Activity, 
  ExternalLink,
  ShieldAlert,
  FolderLock
} from "lucide-react";
import { Project } from "../types";

interface AdminPanelProps {
  projects: Project[];
  activeProject: Project;
  onSelectProject: (p: Project) => void;
  onAddProject: (p: Project) => void;
}

export default function AdminPanel({
  projects,
  activeProject,
  onSelectProject,
  onAddProject
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<"projects" | "rbac" | "logs" | "notifications">("projects");
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectRegion, setNewProjectRegion] = useState("");
  const [newProjectDesc, setNewProjectDesc] = useState("");

  const handleCreateProject = (e: FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim() || !newProjectRegion.trim()) return;

    onAddProject({
      id: Math.random().toString(),
      name: newProjectName,
      regionName: newProjectRegion,
      description: newProjectDesc || "Custom urban resilience architectural assessment.",
      center: { lat: 37.774929, lng: -122.419416 }, // Default to SF center, jumpable in map
      zoom: 12,
      created: new Date().toLocaleDateString(),
      status: "Active"
    });

    setNewProjectName("");
    setNewProjectRegion("");
    setNewProjectDesc("");
  };

  // RBAC Mock Data
  const collaborators = [
    { name: "Ayush Pradhan", email: "ayush10.pradhan@gmail.com", role: "GIS Administrator", organization: "Smart Cities Division" },
    { name: "Sarah Jenkins", email: "sjenkins@planning.gov", role: "Urban Planner", organization: "Municipal Planning Council" },
    { name: "Dr. Kenji Tanaka", email: "tanaka@eco-analytics.org", role: "Climate Risk Researcher", organization: "Environmental Research Institute" },
    { name: "Elena Rostova", email: "erostova@disaster-response.net", role: "Disaster Coordinator", organization: "Federal Emergency Agency" }
  ];

  // Logs Mock Data
  const logs = [
    { time: "03:17:10", action: "Google Maps API Provider Loaded", service: "Maps JS API", status: "SUCCESS" },
    { time: "03:17:15", action: "Grounding Index Sync initialized", service: "Gemini 3.5 Flash", status: "SUCCESS" },
    { time: "03:18:00", action: "Buffer Analysis calculations compiled", service: "Raster Core", status: "SUCCESS" },
    { time: "03:18:22", action: "Coordinate Geocode search for address", service: "Geocoding API", status: "SUCCESS" }
  ];

  // Notifications Mock Data
  const notifications = [
    { id: 1, type: "danger", title: "Heat Advisory Issued", desc: "Urban Heat Island calculations predict ambient grid cell temperatures exceeding 38°C in southeastern sectors.", date: "Today, 03:00" },
    { id: 2, type: "warning", title: "Raster Layer Buffer Warning", desc: "Population density index overlays active flood hazard vulnerability indicators within coastal segments.", date: "Today, 02:45" },
    { id: 3, type: "success", title: "GIS Dataset Linked", desc: "NDVI tree coverage indices synchronizing successfully with regional climate risk models.", date: "Yesterday" }
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] border border-white/10 rounded-xl bg-[#0c0c0e]/80 backdrop-blur-md overflow-hidden">
      {/* Tab Selectors */}
      <div className="flex bg-[#0c0c0e] border-b border-white/10">
        <button
          onClick={() => setActiveTab("projects")}
          className={`flex-1 py-3 text-xs font-semibold font-display border-b-2 transition-all ${
            activeTab === "projects" 
              ? "border-indigo-500 text-white bg-[#09090b]/40" 
              : "border-transparent text-slate-500 hover:text-slate-300"
          }`}
        >
          Project Scope
        </button>
        <button
          onClick={() => setActiveTab("rbac")}
          className={`flex-1 py-3 text-xs font-semibold font-display border-b-2 transition-all ${
            activeTab === "rbac" 
              ? "border-indigo-500 text-white bg-[#09090b]/40" 
              : "border-transparent text-slate-500 hover:text-slate-300"
          }`}
        >
          Collaboration & RBAC
        </button>
        <button
          onClick={() => setActiveTab("notifications")}
          className={`flex-1 py-3 text-xs font-semibold font-display border-b-2 transition-all ${
            activeTab === "notifications" 
              ? "border-indigo-500 text-white bg-[#09090b]/40" 
              : "border-transparent text-slate-500 hover:text-slate-300"
          }`}
        >
          Safety Alerts
        </button>
        <button
          onClick={() => setActiveTab("logs")}
          className={`flex-1 py-3 text-xs font-semibold font-display border-b-2 transition-all ${
            activeTab === "logs" 
              ? "border-indigo-500 text-white bg-[#09090b]/40" 
              : "border-transparent text-slate-500 hover:text-slate-300"
          }`}
        >
          Audit Logs
        </button>
      </div>

      {/* Main Tab Area */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === "projects" && (
          <div className="space-y-4">
            {/* Active Project Card */}
            <div className="p-3.5 rounded-lg bg-indigo-500/5 border border-indigo-500/10">
              <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">ACTIVE ANALYSIS SCOPE</span>
              <h4 className="text-sm font-semibold text-white mt-1 font-display">{activeProject.name}</h4>
              <p className="text-slate-400 text-xs mt-1 leading-relaxed">{activeProject.description}</p>
              <div className="flex items-center gap-4 mt-2.5 pt-2.5 border-t border-white/10 text-[10px] text-slate-400 font-mono">
                <div>Region: <strong className="text-white">{activeProject.regionName}</strong></div>
                <div>Status: <strong className="text-emerald-400">{activeProject.status}</strong></div>
                <div>Loaded: {activeProject.created}</div>
              </div>
            </div>

            {/* List other projects */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-300 font-display">Switch Spatial Workspace</h4>
              <div className="grid grid-cols-1 gap-2">
                {projects.map((proj) => (
                  <button
                    key={proj.id}
                    onClick={() => onSelectProject(proj)}
                    className={`p-3 text-left rounded-lg border transition-all flex justify-between items-center cursor-pointer ${
                      activeProject.id === proj.id
                        ? "bg-white/5 border-indigo-500"
                        : "bg-white/5 border-white/10 hover:bg-white/10"
                    }`}
                  >
                    <div>
                      <p className="text-xs font-semibold text-white font-display">{proj.name}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{proj.regionName} • {proj.created}</p>
                    </div>
                    {activeProject.id === proj.id && (
                      <span className="text-[9px] bg-indigo-600 text-white px-1.5 py-0.5 rounded font-bold font-mono">
                        ACTIVE
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Create project form */}
            <form onSubmit={handleCreateProject} className="p-3 bg-white/5 border border-white/10 rounded-lg space-y-3.5">
              <h4 className="text-xs font-semibold text-slate-300 flex items-center gap-1 font-display">
                <Plus className="w-3.5 h-3.5 text-indigo-400" />
                Initialize New Project Scope
              </h4>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Project Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. SF Green Cities"
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    className="w-full bg-[#09090b] border border-white/10 rounded p-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Region / Coordinates</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. San Francisco, CA"
                    value={newProjectRegion}
                    onChange={(e) => setNewProjectRegion(e.target.value)}
                    className="w-full bg-[#09090b] border border-white/10 rounded p-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Description</label>
                <input
                  type="text"
                  placeholder="Describe target objectives..."
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                  className="w-full bg-[#09090b] border border-white/10 rounded p-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <button
                type="submit"
                className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded transition-all cursor-pointer"
              >
                Create Workspace Scope
              </button>
            </form>
          </div>
        )}

        {activeTab === "rbac" && (
          <div className="space-y-3">
            <div className="p-3 bg-indigo-500/5 border border-indigo-500/10 rounded-lg text-xs text-slate-300 flex items-start gap-2.5">
              <FolderLock className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white font-display">Role-Based Access Control (RBAC)</p>
                <p className="text-[10px] text-slate-400 mt-0.5 leading-normal">Manage organizational collaborators and permissions securely. Add members to co-author and review map layers.</p>
              </div>
            </div>

            {/* List collaborators */}
            <div className="space-y-2">
              {collaborators.map((user, idx) => (
                <div key={idx} className="p-3 bg-white/5 border border-white/10 rounded-lg flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-full bg-[#09090b] text-[10px] font-bold text-indigo-400 flex items-center justify-center border border-white/10 uppercase">
                      {user.name.split(" ").map(n => n[0]).join("")}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-white font-display">{user.name}</p>
                      <p className="text-[10px] text-slate-400">{user.email} • {user.organization}</p>
                    </div>
                  </div>
                  <span className="text-[9px] font-semibold bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded font-mono">
                    {user.role}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "notifications" && (
          <div className="space-y-2">
            {notifications.map((n) => (
              <div 
                key={n.id} 
                className={`p-3 rounded-lg border flex items-start gap-3 ${
                  n.type === "danger" 
                    ? "bg-red-500/5 border-red-500/10 text-red-100" 
                    : n.type === "warning" 
                    ? "bg-amber-500/5 border-amber-500/10 text-amber-100" 
                    : "bg-emerald-500/5 border-emerald-500/10 text-emerald-100"
                }`}
              >
                {n.type === "danger" ? (
                  <ShieldAlert className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                ) : n.type === "warning" ? (
                  <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-white leading-none font-display">{n.title}</p>
                    <span className="text-[9px] text-slate-400 font-mono">{n.date}</span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">{n.desc}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "logs" && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-display">Live Infrastructure Monitoring</span>
              <span className="text-[9px] bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 px-1.5 py-0.5 rounded font-bold font-mono flex items-center gap-1">
                <Activity className="w-2.5 h-2.5 animate-pulse" />
                SYSTEM OPERATIONAL
              </span>
            </div>

            {/* Logs console */}
            <div className="bg-[#09090b] rounded-lg p-3 border border-white/10 font-mono text-[10px] text-slate-300 space-y-1.5">
              <div className="flex items-center gap-1.5 border-b border-white/10 pb-1.5 text-slate-400">
                <Terminal className="w-3.5 h-3.5 text-indigo-400" />
                <span>Geo-kernel Audit Monitor</span>
              </div>
              <div className="space-y-1">
                {logs.map((log, idx) => (
                  <div key={idx} className="flex items-start justify-between">
                    <div>
                      <span className="text-slate-500">[{log.time}]</span>{" "}
                      <span className="text-slate-400">{log.service}:</span>{" "}
                      <span>{log.action}</span>
                    </div>
                    <span className="text-emerald-400 font-semibold">{log.status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
