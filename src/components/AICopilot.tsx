import { useState, useRef, useEffect } from "react";
import { 
  Send, 
  Bot, 
  User, 
  Sparkles, 
  Search, 
  MapPin, 
  Loader2, 
  HelpCircle, 
  ExternalLink, 
  FileText 
} from "lucide-react";
import { CopilotMessage, GISLayer } from "../types";

interface AICopilotProps {
  activeLayers: GISLayer[];
  currentLocation: { lat: number; lng: number };
  onApplyAIResponse?: (action: string, payload: any) => void;
}

const SAMPLE_PROMPTS = [
  { text: "Where should we build a new green space or park?", tool: "maps" },
  { text: "Identify climate risks or flood-vulnerable zones.", tool: "search" },
  { text: "Find potential sites for solar farm developments.", tool: "maps" },
  { text: "How can we mitigate Urban Heat Island effects here?", tool: "none" }
];

export default function AICopilot({ activeLayers, currentLocation, onApplyAIResponse }: AICopilotProps) {
  const [messages, setMessages] = useState<CopilotMessage[]>([
    {
      id: "welcome",
      sender: "assistant",
      text: "Hello! I am IRA, your Intelligent Resource Architecture copilot. I can analyze active GIS layers, query Google Maps/Search grounding for real-time local conditions, and run suitability scores.",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [input, setInput] = useState("");
  const [selectedTool, setSelectedTool] = useState<"none" | "search" | "maps">("none");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (textToSend: string) => {
    const userText = textToSend.trim();
    if (!userText) return;

    const userMsg: CopilotMessage = {
      id: Math.random().toString(),
      sender: "user",
      text: userText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      // Build active layer text to inject as helper context
      const layerContext = activeLayers.map(l => `- ${l.name} (${l.category}): Weight ${l.weight}%`).join("\n");
      const systemInstruction = `You are IRA (Intelligent Resource Architecture), an elite AI Geospatial GIS consultant.
      The user is analyzing a map at Coordinates: Lat ${currentLocation.lat.toFixed(6)}, Lng ${currentLocation.lng.toFixed(6)}.
      Active GIS Layers:
      ${layerContext || "No custom layers selected yet."}
      
      Always provide analytical, data-driven advice. When using Maps Grounding (googleMaps) or Search Grounding (googleSearch), use recent real-world facts. Return markdown structure.`;

      const response = await fetch("/api/gemini/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userText,
          tool: selectedTool,
          location: currentLocation,
          systemInstruction,
        })
      });

      if (!response.ok) {
        throw new Error("Failed to communicate with IRA server-side API.");
      }

      const data = await response.json();

      const botMsg: CopilotMessage = {
        id: Math.random().toString(),
        sender: "assistant",
        text: data.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        groundingMetadata: data.groundingMetadata
      };

      setMessages(prev => [...prev, botMsg]);
    } catch (error: any) {
      console.error(error);
      const errorMsg: CopilotMessage = {
        id: Math.random().toString(),
        sender: "assistant",
        text: `⚠️ Error: ${error.message || "Failed to retrieve response from Gemini. Please make sure GEMINI_API_KEY is configured in your secrets."}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] border border-white/10 rounded-2xl bg-[#0d1117]/80 backdrop-blur-xl overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.6)]">
      {/* Panel Header */}
      <div className="p-3.5 bg-[#090d14]/90 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
            <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse" />
          </div>
          <div>
            <h3 className="text-xs font-black text-white font-display uppercase tracking-wider">Geospatial AI Copilot</h3>
            <p className="text-[10px] text-slate-500 font-mono font-bold uppercase tracking-wider">POWERED BY GEMINI PRO</p>
          </div>
        </div>
        <div className="text-[9px] bg-[#131a22] px-2.5 py-1 rounded-lg border border-white/10 text-slate-400 font-mono font-bold">
          LIVE SECURE CHANNEL
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-white/5">
        {messages.map((msg) => (
          <div 
            key={msg.id} 
            className={`flex gap-3 ${msg.sender === "user" ? "flex-row-reverse" : "flex-row"}`}
          >
            {/* Avatar */}
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs shrink-0 shadow-md ${
              msg.sender === "user" 
                ? "bg-indigo-600 text-white shadow-indigo-600/20" 
                : "bg-[#131a22] text-slate-300 border border-white/10 shadow-black"
            }`}>
              {msg.sender === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>

            {/* Message Bubble */}
            <div className={`max-w-[82%] rounded-2xl p-3.5 text-xs leading-relaxed ${
              msg.sender === "user" 
                ? "bg-indigo-600/10 text-indigo-100 border border-indigo-500/20 rounded-tr-none shadow-[0_2px_12px_rgba(99,102,241,0.05)]" 
                : "bg-[#131a22]/80 text-slate-200 border border-white/10 rounded-tl-none shadow-[0_2px_12px_rgba(0,0,0,0.2)]"
            }`}>
              {/* Message text with pre-line to format linebreaks nicely */}
              <div className="whitespace-pre-wrap select-text leading-relaxed font-sans">{msg.text}</div>

              {/* Citations/Grounding Links */}
              {msg.groundingMetadata?.groundingChunks && msg.groundingMetadata.groundingChunks.length > 0 && (
                <div className="mt-4 pt-3 border-t border-white/10 space-y-2">
                  <div className="text-[9px] text-slate-400 font-black uppercase tracking-widest flex items-center gap-1.5 font-mono">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                    Verified Grounded Sources
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {msg.groundingMetadata.groundingChunks.map((chunk, i) => {
                      if (chunk.maps) {
                        return (
                          <div key={i} className="bg-[#05070a]/60 p-2.5 rounded-xl border border-white/15 text-[10px] space-y-1">
                            <a 
                              href={chunk.maps.uri} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="text-emerald-400 hover:underline flex items-center gap-1.5 font-bold"
                            >
                              <MapPin className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
                              {chunk.maps.title || "Grounded Google Map Reference"}
                              <ExternalLink className="w-3 h-3 ml-auto text-slate-500" />
                            </a>
                            {chunk.maps.placeAnswerSources?.reviewSnippets && chunk.maps.placeAnswerSources.reviewSnippets.length > 0 && (
                              <p className="text-slate-400 mt-1 italic leading-relaxed text-[9px]">
                                "{chunk.maps.placeAnswerSources.reviewSnippets[0].text}"
                              </p>
                            )}
                          </div>
                        );
                      } else if (chunk.web) {
                        return (
                          <a 
                            key={i}
                            href={chunk.web.uri} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                            className="text-indigo-400 hover:underline flex items-center gap-1.5 text-[10px] bg-[#05070a]/60 p-2 rounded-xl border border-white/15 font-bold"
                          >
                            <Search className="w-3.5 h-3.5 text-indigo-500" />
                            <span className="truncate">{chunk.web.title || "Grounded Search Result"}</span>
                            <ExternalLink className="w-3 h-3 ml-auto text-slate-500 shrink-0" />
                          </a>
                        );
                      }
                      return null;
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-[#131a22] text-slate-300 flex items-center justify-center text-xs shrink-0 border border-white/10 shadow-md">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-[#131a22]/80 rounded-2xl rounded-tl-none p-3.5 text-xs text-slate-400 border border-white/10 flex items-center gap-2.5 shadow-md">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">Retrieving Grounded Insights...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Grounding Mode Tool Toggles */}
      <div className="px-4 py-2.5 bg-[#090d14] border-t border-white/10 flex items-center justify-between">
        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">Cognitive Grounding:</span>
        <div className="flex rounded-xl bg-[#05070a] p-0.5 border border-white/10">
          <button
            onClick={() => setSelectedTool("none")}
            className={`px-3 py-1.5 text-[10px] font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
              selectedTool === "none" 
                ? "bg-[#131a22] text-white shadow-inner" 
                : "text-slate-400 hover:text-white"
            }`}
          >
            Core Model
          </button>
          <button
            onClick={() => setSelectedTool("search")}
            className={`px-3 py-1.5 text-[10px] font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
              selectedTool === "search" 
                ? "bg-indigo-600/25 text-indigo-300 border border-indigo-500/20 shadow-sm" 
                : "text-slate-400 hover:text-white"
            }`}
            title="Google Search Grounding"
          >
            <Search className="w-3 h-3 text-indigo-400" />
            Search
          </button>
          <button
            onClick={() => setSelectedTool("maps")}
            className={`px-3 py-1.5 text-[10px] font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
              selectedTool === "maps" 
                ? "bg-emerald-600/25 text-emerald-300 border border-emerald-500/20 shadow-sm" 
                : "text-slate-400 hover:text-white"
            }`}
            title="Google Maps Location Grounding"
          >
            <MapPin className="w-3 h-3 text-emerald-400" />
            Maps
          </button>
        </div>
      </div>

      {/* Presets and Chat input */}
      <div className="p-3.5 border-t border-white/10 bg-[#090d14]">
        {/* Preset Prompt Suggestions */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          {SAMPLE_PROMPTS.map((p, idx) => (
            <button
              key={idx}
              onClick={() => {
                setSelectedTool(p.tool as "none" | "search" | "maps");
                setInput(p.text);
              }}
              className="p-2 text-left text-[10px] font-semibold rounded-xl bg-[#131a22] hover:bg-[#1c2632] border border-white/5 hover:border-white/10 text-slate-400 hover:text-slate-200 transition-all truncate cursor-pointer shadow-sm"
            >
              {p.text}
            </button>
          ))}
        </div>

        {/* Input box */}
        <form 
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(input);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
            placeholder={
              selectedTool === "maps"
                ? "Ask about nearby local amenities, routing indexes..."
                : selectedTool === "search"
                ? "Ask about recent environmental indices or risk data..."
                : "Ask anything about active overlays or sector metrics..."
            }
            className="flex-1 bg-[#05070a] text-xs rounded-xl px-3.5 py-2.5 border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-inner font-sans font-medium"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-4 bg-indigo-600 hover:bg-indigo-500 disabled:bg-white/5 text-white disabled:text-slate-600 rounded-xl transition-all duration-200 flex items-center justify-center shrink-0 cursor-pointer shadow-md hover:shadow-indigo-600/10"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </form>
      </div>
    </div>
  );
}
