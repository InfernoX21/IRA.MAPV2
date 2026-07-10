import { useState, useEffect, useRef, FormEvent, Fragment } from "react";
import { 
  Map, 
  useMap, 
  AdvancedMarker, 
  Pin, 
  InfoWindow 
} from "@vis.gl/react-google-maps";
import { 
  Layers, 
  Compass, 
  MapPin, 
  Ruler, 
  Trash2, 
  Navigation, 
  Search, 
  Plus, 
  RotateCw,
  Clock,
  ShieldAlert,
  Layers3,
  HelpCircle,
  MousePointerClick,
  Info
} from "lucide-react";
import { GISLayer, Project, HexagonCell } from "../types";
import { calculatePolygonArea } from "../lib/geoUtils";

const DARK_MAP_STYLE = [
  { "elementType": "geometry", "stylers": [{ "color": "#0d0f14" }] },
  { "elementType": "labels.text.stroke", "stylers": [{ "color": "#050608" }] },
  { "elementType": "labels.text.fill", "stylers": [{ "color": "#768294" }] },
  {
    "featureType": "administrative.locality",
    "elementType": "labels.text.fill",
    "stylers": [{ "color": "#94a3b8" }]
  },
  {
    "featureType": "poi",
    "elementType": "labels.text.fill",
    "stylers": [{ "color": "#5e6977" }]
  },
  {
    "featureType": "poi.park",
    "elementType": "geometry",
    "stylers": [{ "color": "#111816" }]
  },
  {
    "featureType": "poi.park",
    "elementType": "labels.text.fill",
    "stylers": [{ "color": "#3f6751" }]
  },
  {
    "featureType": "road",
    "elementType": "geometry",
    "stylers": [{ "color": "#181d24" }]
  },
  {
    "featureType": "road",
    "elementType": "geometry.stroke",
    "stylers": [{ "color": "#0e1115" }]
  },
  {
    "featureType": "road",
    "elementType": "labels.text.fill",
    "stylers": [{ "color": "#526071" }]
  },
  {
    "featureType": "road.highway",
    "elementType": "geometry",
    "stylers": [{ "color": "#232d3a" }]
  },
  {
    "featureType": "road.highway",
    "elementType": "geometry.stroke",
    "stylers": [{ "color": "#151b22" }]
  },
  {
    "featureType": "road.highway",
    "elementType": "labels.text.fill",
    "stylers": [{ "color": "#7da0c1" }]
  },
  {
    "featureType": "water",
    "elementType": "geometry",
    "stylers": [{ "color": "#06090c" }]
  },
  {
    "featureType": "water",
    "elementType": "labels.text.fill",
    "stylers": [{ "color": "#2e3a47" }]
  }
];

// Native Google Maps Polyline wrapper component for React
function GoogleMapPolyline({ 
  path, 
  options 
}: { 
  path: { lat: number; lng: number }[], 
  options?: any 
}) {
  const map = useMap();
  const polylineRef = useRef<google.maps.Polyline | null>(null);

  useEffect(() => {
    if (!map) return;

    const polyline = new google.maps.Polyline({
      path,
      ...options,
    });

    polyline.setMap(map);
    polylineRef.current = polyline;

    return () => {
      polyline.setMap(null);
    };
  }, [map, path, JSON.stringify(options)]);

  return null;
}

// Native Google Maps Polygon wrapper component for React
function GoogleMapPolygon({ 
  paths, 
  options, 
  onClick, 
  onMouseOver, 
  onMouseOut 
}: { 
  key?: string,
  paths: { lat: number; lng: number }[], 
  options?: any, 
  onClick?: () => void,
  onMouseOver?: () => void,
  onMouseOut?: () => void
}) {
  const map = useMap();
  const polygonRef = useRef<google.maps.Polygon | null>(null);

  useEffect(() => {
    if (!map) return;

    const polygon = new google.maps.Polygon({
      paths,
      ...options,
    });

    polygon.setMap(map);
    polygonRef.current = polygon;

    let clickListener: google.maps.MapsEventListener | null = null;
    let overListener: google.maps.MapsEventListener | null = null;
    let outListener: google.maps.MapsEventListener | null = null;

    if (onClick && options?.clickable !== false) {
      clickListener = polygon.addListener("click", onClick);
    }
    if (onMouseOver && options?.clickable !== false) {
      overListener = polygon.addListener("mouseover", onMouseOver);
    }
    if (onMouseOut && options?.clickable !== false) {
      outListener = polygon.addListener("mouseout", onMouseOut);
    }

    return () => {
      polygon.setMap(null);
      if (clickListener) clickListener.remove();
      if (overListener) overListener.remove();
      if (outListener) outListener.remove();
    };
  }, [map, paths, JSON.stringify(options)]);

  return null;
}

interface MapDashboardProps {
  layers: GISLayer[];
  activeProject: Project;
  selectedTool: "marker" | "ruler" | "aoi" | "none";
  aoiPoints: { lat: number; lng: number }[];
  onAoiPointAdded: (coords: { lat: number; lng: number }) => void;
  onClearAoi: () => void;
  hexagonCells: HexagonCell[];
  selectedCell: HexagonCell | null;
  onSelectCell: (cell: HexagonCell | null) => void;
  hoveredCell?: HexagonCell | null;
  onHoverCell?: (cell: HexagonCell | null) => void;
  activeLayerId: string;
  overlayOpacity: number;
  timelineYear: number;
  policySimulation: boolean;
  onCoordinatesSelect?: (coords: { lat: number; lng: number }) => void;
}

export default function MapDashboard({ 
  layers, 
  activeProject, 
  selectedTool,
  aoiPoints,
  onAoiPointAdded,
  onClearAoi,
  hexagonCells,
  selectedCell,
  onSelectCell,
  hoveredCell: hoveredCellProp,
  onHoverCell,
  activeLayerId,
  overlayOpacity,
  timelineYear,
  policySimulation,
  onCoordinatesSelect
}: MapDashboardProps) {
  const map = useMap();
  const [mapType, setMapType] = useState<"roadmap" | "satellite" | "hybrid" | "terrain">("hybrid");
  const [is3D, setIs3D] = useState(false);
  const [trafficVisible, setTrafficVisible] = useState(false);
  const [transitVisible, setTransitVisible] = useState(false);
  const [hoveredCellLocal, setHoveredCellLocal] = useState<HexagonCell | null>(null);
  
  const hoveredCell = hoveredCellProp !== undefined ? hoveredCellProp : hoveredCellLocal;
  const setHoveredCell = (cell: HexagonCell | null) => {
    setHoveredCellLocal(cell);
    if (onHoverCell) onHoverCell(cell);
  };
  
  // Custom sketch node elements
  const [drawnMarkers, setDrawnMarkers] = useState<{ id: string; lat: number; lng: number; label: string }[]>([]);
  const [rulerPoints, setRulerPoints] = useState<{ lat: number; lng: number }[]>([]);
  const [rulerDistance, setRulerDistance] = useState<number | null>(null);

  // Layer objects
  const trafficLayerRef = useRef<google.maps.TrafficLayer | null>(null);
  const transitLayerRef = useRef<google.maps.TransitLayer | null>(null);


  // Sync center only when the active project ID or center coordinates actually change
  const prevProjectRef = useRef<{ id: string; lat: number; lng: number } | null>(null);

  useEffect(() => {
    if (map && activeProject) {
      const currentSignature = {
        id: activeProject.id,
        lat: activeProject.center.lat,
        lng: activeProject.center.lng
      };
      
      const hasChanged = !prevProjectRef.current || 
        prevProjectRef.current.id !== currentSignature.id ||
        prevProjectRef.current.lat !== currentSignature.lat ||
        prevProjectRef.current.lng !== currentSignature.lng;

      if (hasChanged) {
        map.setCenter(activeProject.center);
        map.setZoom(activeProject.zoom);
        prevProjectRef.current = currentSignature;
      }
    }
  }, [map, activeProject]);

  // Handle 3D mode tilting
  useEffect(() => {
    if (!map) return;
    if (is3D) {
      map.setTilt(45);
      map.setHeading(30);
    } else {
      map.setTilt(0);
      map.setHeading(0);
    }
  }, [map, is3D]);

  // Traffic Effect
  useEffect(() => {
    if (!map) return;
    if (trafficVisible) {
      if (!trafficLayerRef.current) {
        trafficLayerRef.current = new google.maps.TrafficLayer();
      }
      trafficLayerRef.current.setMap(map);
    } else {
      if (trafficLayerRef.current) {
        trafficLayerRef.current.setMap(null);
      }
    }
  }, [map, trafficVisible]);

  // Transit Effect
  useEffect(() => {
    if (!map) return;
    if (transitVisible) {
      if (!transitLayerRef.current) {
        transitLayerRef.current = new google.maps.TransitLayer();
      }
      transitLayerRef.current.setMap(map);
    } else {
      if (transitLayerRef.current) {
        transitLayerRef.current.setMap(null);
      }
    }
  }, [map, transitVisible]);

  // Map clicks coordinate dispatcher
  const handleMapClick = (e: any) => {
    const latLng = e.detail?.latLng || e.latLng;
    if (!latLng) return;
    const clickedLat = typeof latLng.lat === "function" ? latLng.lat() : latLng.lat;
    const clickedLng = typeof latLng.lng === "function" ? latLng.lng() : latLng.lng;

    if (onCoordinatesSelect) {
      onCoordinatesSelect({ lat: clickedLat, lng: clickedLng });
    }

    if (selectedTool === "aoi") {
      if (aoiPoints.length < 4) {
        onAoiPointAdded({ lat: clickedLat, lng: clickedLng });
      }
    } else if (selectedTool === "marker") {
      setDrawnMarkers(prev => [
        ...prev,
        {
          id: Math.random().toString(),
          lat: clickedLat,
          lng: clickedLng,
          label: `Resource Node #${prev.length + 1}`
        }
      ]);
    } else if (selectedTool === "ruler") {
      const newPoints = [...rulerPoints, { lat: clickedLat, lng: clickedLng }];
      setRulerPoints(newPoints);
      
      if (newPoints.length > 1) {
        let totalDist = 0;
        for (let i = 0; i < newPoints.length - 1; i++) {
          totalDist += haversineDistance(newPoints[i], newPoints[i + 1]);
        }
        setRulerDistance(totalDist);
      }
    }
  };

  const haversineDistance = (p1: { lat: number; lng: number }, p2: { lat: number; lng: number }) => {
    const R = 6371e3; // metres
    const phi1 = (p1.lat * Math.PI) / 180;
    const phi2 = (p2.lat * Math.PI) / 180;
    const deltaPhi = ((p2.lat - p1.lat) * Math.PI) / 180;
    const deltaLambda = ((p2.lng - p1.lng) * Math.PI) / 180;

    const a =
      Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
      Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  };


  const clearDrawing = () => {
    setDrawnMarkers([]);
    setRulerPoints([]);
    setRulerDistance(null);
  };

  // Compute live Monte Carlo modified environmental variable score
  const getModifiedScore = (cell: HexagonCell, type: string) => {
    // Delta values over years (+5 Years or +10 Years)
    const isFiveY = timelineYear === 5;
    const isTenY = timelineYear === 10;
    
    // Impact of policy simulation (green zoning laws)
    const policyNdviBoost = policySimulation ? 12 : 0;
    const policyHeatReduction = policySimulation ? 10 : 0;
    const policyAqiReduction = policySimulation ? 20 : 0;
    const policyTreeBoost = policySimulation ? 15 : 0;
    const policyConstructionPenalty = policySimulation && (cell.floodScore > 40) ? 25 : 0;

    // Check if type is a custom layer
    if (type.startsWith("custom_")) {
      const customLayer = layers.find(l => l.id === type);
      if (customLayer) {
        if (customLayer.customCoordinates && customLayer.customCoordinates.length > 0) {
          let minDistance = Infinity;
          customLayer.customCoordinates.forEach((pt: any) => {
            const d = Math.sqrt(Math.pow(cell.center.lat - pt.lat, 2) + Math.pow(cell.center.lng - pt.lng, 2));
            if (d < minDistance) minDistance = d;
          });
          const maxD = 0.05;
          return Math.round(Math.max(0, 1 - (minDistance / maxD)) * 100);
        } else {
          // coordinate-seeded deterministic value
          const latVal = Math.sin(cell.center.lat * 900) * 50 + 50;
          const lngVal = Math.cos(cell.center.lng * 900) * 50 + 50;
          return Math.round((latVal + lngVal) / 2);
        }
      }
    }

    switch (type) {
      case "ndvi":
        // Green cover declines due to urban sprawl, offset by policy
        return Math.round(Math.max(2, cell.ndvi - (isFiveY ? 6 : isTenY ? 15 : 0) + policyNdviBoost));
      case "heat":
        // Heat Island effect increases as greenery drops, offset by policy
        return Math.round(Math.min(100, Math.max(10, cell.heatScore + (isFiveY ? 8 : isTenY ? 18 : 0) - policyHeatReduction)));
      case "flood":
        // Storm surges raise flood hazards
        return Math.round(Math.min(100, Math.max(0, cell.floodScore + (isFiveY ? 10 : isTenY ? 22 : 0))));
      case "aqi":
        // Particulate pollution worsens with traffic density, offset by policy
        return Math.round(Math.min(250, Math.max(5, cell.aqi + (isFiveY ? 12 : isTenY ? 30 : 0) - policyAqiReduction)));
      case "solar":
        return cell.solarPotential; // Solar irradiance remains relatively steady
      case "construction":
        // Lower scores as high-hazard flood zones build out or become forbidden, plus strict policy restrictions
        const fMod = isFiveY ? 10 : isTenY ? 22 : 0;
        return Math.round(Math.max(5, cell.constructionScore - (cell.floodScore + fMod > 60 ? 15 : 0) - policyConstructionPenalty));
      case "tree":
        // Searing summer temperatures reduce tree planting suitability, offset by policy greening support
        return Math.round(Math.max(4, cell.treeSuitability - (isFiveY ? 7 : isTenY ? 16 : 0) + policyTreeBoost));
      case "suitability":
      default:
        // Adjust overall MCDA score dynamically
        const ndviVal = Math.max(2, cell.ndvi - (isFiveY ? 6 : isTenY ? 15 : 0) + policyNdviBoost);
        const heatVal = Math.max(10, cell.heatScore + (isFiveY ? 8 : isTenY ? 18 : 0) - policyHeatReduction);
        const floodVal = Math.min(100, cell.floodScore + (isFiveY ? 10 : isTenY ? 22 : 0));
        const aqiVal = Math.round(Math.min(250, Math.max(5, cell.aqi + (isFiveY ? 12 : isTenY ? 30 : 0) - policyAqiReduction)));
        const solarVal = cell.solarPotential;
        const constructionVal = Math.max(5, cell.constructionScore - (cell.floodScore + (isFiveY ? 10 : isTenY ? 22 : 0) > 60 ? 15 : 0) - policyConstructionPenalty);
        const treeVal = Math.max(4, cell.treeSuitability - (isFiveY ? 7 : isTenY ? 16 : 0) + policyTreeBoost);

        let sumOfWeightedScores = 0;
        let sumOfWeights = 0;

        layers.forEach((layer) => {
          if (!layer.visible) return;
          const w = layer.weight || 0;
          let s = 50;
          if (layer.id === "ndvi") s = ndviVal;
          else if (layer.id === "heat") s = 100 - heatVal;
          else if (layer.id === "flood") s = 100 - floodVal;
          else if (layer.id === "aqi") s = Math.max(0, 100 - (aqiVal * 100 / 250));
          else if (layer.id === "elevation") s = Math.min(100, (cell.elevation * 100 / 250));
          else if (layer.id === "solar") s = solarVal;
          else if (layer.id === "construction") s = constructionVal;
          else if (layer.id === "tree") s = treeVal;
          else if (layer.id.startsWith("custom_")) {
            if (layer.customCoordinates && layer.customCoordinates.length > 0) {
              let minDistance = Infinity;
              layer.customCoordinates.forEach((pt: any) => {
                const d = Math.sqrt(Math.pow(cell.center.lat - pt.lat, 2) + Math.pow(cell.center.lng - pt.lng, 2));
                if (d < minDistance) minDistance = d;
              });
              const maxD = 0.05;
              s = Math.round(Math.max(0, 1 - (minDistance / maxD)) * 100);
            } else {
              const latVal = Math.sin(cell.center.lat * 900) * 50 + 50;
              const lngVal = Math.cos(cell.center.lng * 900) * 50 + 50;
              s = Math.round((latVal + lngVal) / 2);
            }
          }

          sumOfWeightedScores += s * w;
          sumOfWeights += w;
        });

        if (sumOfWeights > 0) {
          return Math.round(sumOfWeightedScores / sumOfWeights);
        }
        return 50;
    }
  };

  const darkenRgba = (rgbaStr: string, amount = 0.7) => {
    const match = rgbaStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d\.]+))?\)/);
    if (match) {
      const r = Math.round(parseInt(match[1]) * amount);
      const g = Math.round(parseInt(match[2]) * amount);
      const b = Math.round(parseInt(match[3]) * amount);
      const a = match[4] !== undefined ? parseFloat(match[4]) : 1.0;
      return `rgba(${r}, ${g}, ${b}, ${a})`;
    }
    return rgbaStr;
  };

  // Color generator based on active layer overlay
  const getHexagonFillColor = (cell: HexagonCell) => {
    const score = getModifiedScore(cell, activeLayerId);
    
    switch (activeLayerId) {
      case "suitability":
        // Standard Green-Yellow-Red
        if (score >= 75) return `rgba(16, 185, 129, ${overlayOpacity})`; // Emerald
        if (score >= 50) return `rgba(234, 179, 8, ${overlayOpacity})`; // Yellow
        return `rgba(239, 68, 68, ${overlayOpacity})`; // Red
      case "heat":
        // Yellow to Dark Orange Heat
        return `rgba(249, 115, 22, ${(score / 100) * overlayOpacity})`;
      case "flood":
        // Cyan to Deep Blue Flood water
        return `rgba(59, 130, 246, ${(score / 100) * overlayOpacity})`;
      case "aqi":
        // Purple air quality particles
        return `rgba(168, 85, 247, ${(score / 150) * overlayOpacity})`;
      case "ndvi":
        // Bright Green leaf canopy
        return `rgba(34, 197, 94, ${(score / 100) * overlayOpacity})`;
      case "elevation":
        // Grayscale terrain elevation heights
        return `rgba(148, 163, 184, ${(score / 250) * overlayOpacity})`;
      case "solar":
        // Bright gold annual irradiance
        return `rgba(245, 158, 11, ${(score / 100) * overlayOpacity})`;
      case "construction":
        // Sandy brown structures
        return `rgba(217, 119, 6, ${(score / 100) * overlayOpacity})`;
      case "tree":
        // Teal soil and climate
        return `rgba(13, 148, 136, ${(score / 100) * overlayOpacity})`;
      default:
        return `rgba(120, 120, 120, ${overlayOpacity})`;
    }
  };

  const getHexagonBorderColor = (cell: HexagonCell) => {
    const isHovered = hoveredCell?.id === cell.id;
    const isSelected = selectedCell?.id === cell.id;
    
    if (isSelected) return "#ffffff";
    if (isHovered) return "#6366f1"; // Indigo neon border on mouse-hover
    
    const fill = getHexagonFillColor(cell);
    // Replace transparency value with solid borders
    return fill.replace(/[\d\.]+\)$/, "0.95)");
  };

  return (
    <div className="relative w-full h-[calc(100vh-140px)] rounded-2xl overflow-hidden border border-white/10 bg-[#05070a] shadow-[0_12px_40px_rgba(0,0,0,0.8)]" id="map-dashboard-container">
      
      {/* Map Control Bar (Floating Top) */}
      <div className="absolute top-4 left-4 right-4 z-10 flex flex-wrap gap-3 items-center justify-between pointer-events-none">
        
        {/* Left Control Group: Map Mode & Overlay Layers Toggles */}
        <div className="flex flex-wrap items-center gap-2 pointer-events-auto bg-[#0d1117]/85 backdrop-blur-xl p-2 rounded-xl border border-white/15 shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
          {/* Map Types */}
          <div className="flex items-center gap-1 rounded-lg bg-[#05070a]/85 p-1 border border-white/5">
            {(["roadmap", "satellite", "hybrid", "terrain"] as const).map((type) => (
              <button
                key={type}
                onClick={() => setMapType(type)}
                className={`px-3 py-1 text-[10px] font-bold font-display rounded-md capitalize transition-all duration-200 ${
                  mapType === type 
                    ? "bg-indigo-600 text-white shadow-[0_2px_10px_rgba(99,102,241,0.4)]" 
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          <div className="h-5 w-[1px] bg-white/10 mx-1" />

          {/* 3D View tilt */}
          <button
            onClick={() => setIs3D(!is3D)}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-bold font-display flex items-center gap-1.5 transition-all duration-200 cursor-pointer ${
              is3D 
                ? "bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.15)]" 
                : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
            }`}
            title="Toggle 3D View Angle"
          >
            <RotateCw className={`w-3.5 h-3.5 ${is3D ? "animate-spin" : ""}`} />
            <span>3D Orbit</span>
          </button>

          {/* Traffic / Transit toggles */}
          <button
            onClick={() => setTrafficVisible(!trafficVisible)}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-bold font-display flex items-center gap-1.5 transition-all duration-200 cursor-pointer ${
              trafficVisible 
                ? "bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-[0_0_15px_rgba(245,158,11,0.15)]" 
                : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
            }`}
            title="Toggle Traffic Layer"
          >
            <Compass className="w-3.5 h-3.5 text-amber-500" />
            <span className="hidden sm:inline">Traffic</span>
          </button>

          <button
            onClick={() => setTransitVisible(!transitVisible)}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-bold font-display flex items-center gap-1.5 transition-all duration-200 cursor-pointer ${
              transitVisible 
                ? "bg-blue-500/15 text-blue-400 border border-blue-500/30 shadow-[0_0_15px_rgba(59,130,246,0.15)]" 
                : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
            }`}
            title="Toggle Transit Layer"
          >
            <Navigation className="w-3.5 h-3.5 text-blue-500" />
            <span className="hidden sm:inline">Transit</span>
          </button>
        </div>

      </div>

      {/* Floating Bottom Left: Selected Area Analysis panel */}
      <div className="absolute bottom-4 left-4 z-10 flex flex-col gap-2 pointer-events-auto">
        {(selectedTool === "aoi" || aoiPoints.length > 0) && (
          <div className="bg-[#131a22]/90 backdrop-blur-xl p-4 rounded-2xl border border-indigo-500/20 shadow-[0_12px_40px_rgba(0,0,0,0.6)] w-[310px] sm:w-[340px]">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5 mb-3">
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5 font-display uppercase tracking-wider">
                <MousePointerClick className="w-4 h-4 text-cyan-400 animate-pulse" />
                Selected Sector Model
              </h4>
              <span className="font-mono bg-indigo-500/15 border border-indigo-500/30 px-2 py-0.5 rounded-md text-indigo-300 text-[10px] font-bold shadow-[0_0_10px_rgba(99,102,241,0.1)]">
                {aoiPoints.length} of 4 nodes
              </span>
            </div>

            {aoiPoints.length < 4 ? (
              <div className="space-y-3">
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Designate custom boundary. Plot <strong className="text-white font-medium">4 geographic coordinate vertex points</strong> directly on the central viewport to establish the twin grid.
                </p>
                {aoiPoints.length > 0 ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[10px] text-slate-300 font-mono">
                      <span>Plotted Bounds:</span>
                      <span className="font-mono text-cyan-400 font-bold">{aoiPoints.length} / 4</span>
                    </div>
                    <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden border border-white/5">
                      <div className="bg-gradient-to-r from-indigo-500 to-cyan-400 h-full transition-all duration-300" style={{ width: `${(aoiPoints.length / 4) * 100}%` }} />
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-[10px] text-amber-400 bg-amber-500/10 border border-amber-500/20 p-2.5 rounded-lg font-mono">
                    <Info className="w-4 h-4 shrink-0 text-amber-500" />
                    <span>LIDAR Grid ready. Awaiting coordinate input plots.</span>
                  </div>
                )}
                {aoiPoints.length > 0 && (
                  <button
                    onClick={onClearAoi}
                    className="w-full mt-2 py-1.5 text-[10px] font-bold font-display bg-red-500/15 hover:bg-red-500/25 border border-red-500/25 text-red-400 rounded-lg transition-all duration-200 cursor-pointer"
                  >
                    Reset Coordinate Array
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-400">
                  <div className="bg-[#0d1117] border border-white/5 p-2 rounded-xl">
                    <div className="text-[9px] uppercase font-mono text-slate-500">BOUNDS AREA</div>
                    <div className="text-white font-bold font-mono mt-0.5 text-xs">
                      {calculatePolygonArea(aoiPoints).toFixed(2)} km²
                    </div>
                  </div>
                  <div className="bg-[#0d1117] border border-white/5 p-2 rounded-xl">
                    <div className="text-[9px] uppercase font-mono text-slate-500">CELL RESOLUTION</div>
                    <div className="text-white font-bold font-mono mt-0.5 text-xs">
                      {hexagonCells.length} cells
                    </div>
                  </div>
                </div>

                {hexagonCells.length > 0 ? (
                  <div className="space-y-2 border-t border-white/10 pt-2.5">
                    <div className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider font-mono flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-indigo-400" />
                      Analytical Matrix Indices:
                    </div>
                    
                    <div className="space-y-1.5">
                      {[
                        { 
                          name: "Overall Suitability", 
                          score: Math.round(hexagonCells.reduce((acc, c) => acc + getModifiedScore(c, "suitability"), 0) / hexagonCells.length),
                          color: "bg-indigo-500",
                        },
                        { 
                          name: "Extreme Heat (UHI)", 
                          score: Math.round(hexagonCells.reduce((acc, c) => acc + getModifiedScore(c, "heat"), 0) / hexagonCells.length),
                          color: "bg-orange-500",
                        },
                        { 
                          name: "Flood Hazard Vector", 
                          score: Math.round(hexagonCells.reduce((acc, c) => acc + getModifiedScore(c, "flood"), 0) / hexagonCells.length),
                          color: "bg-blue-500",
                        },
                        { 
                          name: "Forest Canopy Cover (NDVI)", 
                          score: Math.round(hexagonCells.reduce((acc, c) => acc + getModifiedScore(c, "ndvi"), 0) / hexagonCells.length),
                          color: "bg-emerald-500",
                        },
                      ].map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between text-[11px] text-slate-300 bg-[#0d1117] px-2.5 py-1.5 rounded-lg border border-white/5 hover:border-white/10 transition-colors">
                          <span className="flex items-center gap-1.5 text-[10px]">
                            <span className={`w-2 h-2 rounded-full ${item.color} shadow-[0_0_8px_currentColor]`} style={{ color: item.color.replace('bg-', 'var(--color-') }} />
                            {item.name}
                          </span>
                          <span className="font-mono font-bold text-white shrink-0">{item.score}/100</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-[10px] text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 p-2.5 rounded-lg font-mono text-center animate-pulse">
                    Synthesizing cellular twin matrix...
                  </div>
                )}

                <button
                  onClick={onClearAoi}
                  className="w-full mt-1.5 py-2 text-[10px] font-bold font-display bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 rounded-lg transition-all duration-200 cursor-pointer"
                >
                  Discard Boundary & Redraw
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Floating Bottom Right: Active Legend / Workspace Info */}
      {(drawnMarkers.length > 0 || rulerPoints.length > 0 || hexagonCells.length > 0) && (
        <div className="absolute bottom-4 right-4 z-10 bg-[#131a22]/90 backdrop-blur-xl p-4 rounded-2xl border border-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.6)] text-[11px] flex flex-col gap-2.5 min-w-[200px] pointer-events-auto">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <span className="font-bold text-indigo-400 font-display uppercase tracking-wider text-[10px]">Active Geospatial Overlay</span>
            <button 
              onClick={clearDrawing}
              className="text-slate-400 hover:text-red-400 transition-colors cursor-pointer"
              title="Clear All Sketches"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          {hexagonCells.length > 0 && (
            <div className="text-slate-300 flex items-center justify-between font-mono text-[10px]">
              <span>⬡ Active Nodes:</span>
              <strong className="text-white font-bold">{hexagonCells.length} cells</strong>
            </div>
          )}
          {drawnMarkers.length > 0 && (
            <div className="text-slate-300 flex items-center justify-between font-mono text-[10px]">
              <span>📌 Custom Markers:</span>
              <strong className="text-emerald-400 font-bold">{drawnMarkers.length}</strong>
            </div>
          )}
          {rulerPoints.length > 0 && (
            <div className="text-slate-300 flex flex-col gap-1 border-t border-white/5 pt-2">
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span>📏 Ruler Segments:</span>
                <strong className="text-amber-400 font-bold">{rulerPoints.length}</strong>
              </div>
              {rulerDistance !== null && (
                <div className="bg-amber-500/10 border border-amber-500/20 rounded px-2 py-1 text-amber-400 font-bold font-mono text-[10px] mt-1 text-center">
                  Distance: {(rulerDistance / 1000).toFixed(3)} km
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Main Google Map Canvas */}
      <div className="w-full h-full">
        <Map
          defaultCenter={activeProject.center}
          defaultZoom={activeProject.zoom}
          mapId="IRA_WORKSPACE_MAP_ID"
          mapTypeId={mapType}
          onClick={handleMapClick}
          fullscreenControl={false}
          mapTypeControl={false}
          streetViewControl={true}
          zoomControl={true}
          styles={DARK_MAP_STYLE}
          style={{ width: "100%", height: "100%" }}
          internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
        >
          {/* Render markers for clicked AOI Points */}
          {aoiPoints.map((pt, idx) => (
            <AdvancedMarker
              key={`aoi-pin-${idx}`}
              position={pt}
            >
              <div className="relative flex items-center justify-center">
                <div className="absolute w-8 h-8 bg-indigo-500/30 rounded-full animate-ping" />
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-600 to-indigo-800 border-2 border-white shadow-[0_3px_10px_rgba(0,0,0,0.6)] flex items-center justify-center text-[10px] font-bold text-white">
                  {idx + 1}
                </div>
              </div>
            </AdvancedMarker>
          ))}

          {/* Render translucent polygon connecting completed AOI points */}
          {aoiPoints.length === 4 && (
            <GoogleMapPolygon
              paths={aoiPoints}
              options={{
                fillColor: "#6366f1",
                fillOpacity: 0.08,
                strokeColor: "#6366f1",
                strokeOpacity: 0.8,
                strokeWeight: 2,
                clickable: false,
              }}
            />
          )}

          {/* Render polyline connecting custom plotted points while drawing */}
          {aoiPoints.length > 1 && aoiPoints.length < 4 && (
            <GoogleMapPolyline
              path={aoiPoints}
              options={{
                strokeColor: "#6366f1",
                strokeOpacity: 0.8,
                strokeWeight: 2.0,
                geodesic: true,
              }}
            />
          )}

          {/* Render hexagonal cellular digital twin network */}
          {hexagonCells.map((cell) => {
            const isClickable = selectedTool === "none" || (selectedTool === "aoi" && aoiPoints.length >= 4);
            const score = getModifiedScore(cell, activeLayerId);
            const hexRadiusLat = Math.abs(cell.vertices[0].lat - cell.center.lat);
            
            // Subtle 3D height extrusion in 2D view, pop up in 3D orbit tilt
            const height = (score / 100) * hexRadiusLat * (is3D ? 1.0 : 0.22);
            
            const fillColor = getHexagonFillColor(cell);
            const borderColor = getHexagonBorderColor(cell);
            
            // Calculate top vertices
            const topVertices = cell.vertices.map(v => ({ lat: v.lat + height, lng: v.lng }));
            
            // Shading factors for 3D side walls to simulate lighting
            const shadingFactors = [0.8, 0.65, 0.5, 0.6, 0.75, 0.9];
            
            return (
              <Fragment key={cell.id}>
                {/* 3D Side Walls */}
                {height > 0 && cell.vertices.map((v, i) => {
                  const nextIdx = (i + 1) % 6;
                  const wallPath = [
                    v,
                    cell.vertices[nextIdx],
                    topVertices[nextIdx],
                    topVertices[i]
                  ];
                  const wallColor = darkenRgba(fillColor, shadingFactors[i]);
                  
                  return (
                    <GoogleMapPolygon
                      key={`${cell.id}-wall-${i}`}
                      paths={wallPath}
                      onClick={isClickable ? () => onSelectCell(cell) : undefined}
                      onMouseOver={isClickable ? () => setHoveredCell(cell) : undefined}
                      onMouseOut={isClickable ? () => setHoveredCell(null) : undefined}
                      options={{
                        fillColor: wallColor,
                        fillOpacity: 1.0,
                        strokeColor: wallColor,
                        strokeOpacity: 0.3,
                        strokeWeight: 0.5,
                        clickable: isClickable,
                        zIndex: hoveredCell?.id === cell.id || selectedCell?.id === cell.id ? 95 : 9,
                      }}
                    />
                  );
                })}
                
                {/* Top Hexagon Face */}
                <GoogleMapPolygon
                  paths={topVertices}
                  onClick={isClickable ? () => onSelectCell(cell) : undefined}
                  onMouseOver={isClickable ? () => setHoveredCell(cell) : undefined}
                  onMouseOut={isClickable ? () => setHoveredCell(null) : undefined}
                  options={{
                    fillColor: fillColor,
                    fillOpacity: 1.0,
                    strokeColor: borderColor,
                    strokeOpacity: hoveredCell?.id === cell.id || selectedCell?.id === cell.id ? 1.0 : 0.6,
                    strokeWeight: hoveredCell?.id === cell.id || selectedCell?.id === cell.id ? 2.5 : 0.75,
                    clickable: isClickable,
                    zIndex: hoveredCell?.id === cell.id || selectedCell?.id === cell.id ? 100 : 10,
                  }}
                />
              </Fragment>
            );
          })}

          {/* Render custom sketched pins */}
          {drawnMarkers.map((marker) => (
            <AdvancedMarker
              key={marker.id}
              position={{ lat: marker.lat, lng: marker.lng }}
              title={marker.label}
            >
              <Pin background="#10b981" glyphColor="#fff" scale={0.8} />
            </AdvancedMarker>
          ))}

          {/* Render custom ruler dots */}
          {rulerPoints.map((pt, idx) => (
            <AdvancedMarker
              key={`ruler-node-${idx}`}
              position={pt}
            >
              <div className="w-3.5 h-3.5 rounded-full bg-amber-500 border-2 border-white shadow-[0_2px_8px_rgba(0,0,0,0.5)]" />
            </AdvancedMarker>
          ))}

          {/* Map Hover Cell Overlay Window */}
          {hoveredCell && !selectedCell && (
            <InfoWindow
              position={hoveredCell.center}
              headerDisabled={true}
              pixelOffset={[0, -6]}
            >
              <div className="text-slate-900 p-2 min-w-[170px] select-none font-sans gm-hover-window">
                <div className="font-bold text-xs flex items-center justify-between border-b border-slate-200 pb-1.5 mb-1.5 font-display text-indigo-950">
                  <span>Sector Node {hoveredCell.id.toUpperCase()}</span>
                  <span className="text-indigo-600 font-bold font-mono">{getModifiedScore(hoveredCell, "suitability")}%</span>
                </div>
                <div className="grid grid-cols-2 gap-y-1 gap-x-3 text-[10px] text-slate-600 font-mono">
                  <div>🌡️ Heat: {getModifiedScore(hoveredCell, "heat")}</div>
                  <div>🌊 Flood: {getModifiedScore(hoveredCell, "flood")}</div>
                  <div>🍃 NDVI: {getModifiedScore(hoveredCell, "ndvi")}</div>
                  <div>🌫️ AQI: {getModifiedScore(hoveredCell, "aqi")}</div>
                </div>
                <div className="text-[8px] uppercase tracking-wider text-slate-400 mt-2 text-right">
                  Elevation: {hoveredCell.elevation}m
                </div>
              </div>
            </InfoWindow>
          )}

          {/* Map Clicked Cell Full Detailed Window */}
          {selectedCell && (
            <InfoWindow
              position={selectedCell.center}
              headerDisabled={true}
              onCloseClick={() => onSelectCell(null)}
              pixelOffset={[0, -6]}
            >
              <div className="text-slate-900 p-3 max-w-[260px] select-text font-sans">
                <div className="font-bold text-xs flex items-center justify-between border-b border-slate-200 pb-2 mb-2 font-display text-indigo-950">
                  <span className="flex items-center gap-1.5">
                    <Layers3 className="w-4 h-4 text-indigo-600" />
                    Node Inspection: {selectedCell.id.toUpperCase()}
                  </span>
                  <span className="bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold text-[11px] px-2 py-0.5 rounded-md font-mono shadow-[0_1px_4px_rgba(99,102,241,0.1)]">
                    Score: {getModifiedScore(selectedCell, "suitability")}/100
                  </span>
                </div>
                
                <div className="space-y-2.5 text-[10px]">
                  <div className="grid grid-cols-2 gap-1.5 bg-slate-50 p-2 rounded-lg border border-slate-100 font-mono text-slate-600">
                    <div>🌡️ Thermal: {getModifiedScore(selectedCell, "heat")}</div>
                    <div>🌊 Hydrologic: {getModifiedScore(selectedCell, "flood")}</div>
                    <div>🍃 Vegetation: {getModifiedScore(selectedCell, "ndvi")}</div>
                    <div>🌫️ Aerosol: {getModifiedScore(selectedCell, "aqi")} AQI</div>
                    <div>⛰️ Altitude: {selectedCell.elevation}m</div>
                    <div>☀️ Solar PV: {getModifiedScore(selectedCell, "solar")}</div>
                  </div>

                  <div className="text-[10px] text-slate-600 font-sans leading-relaxed border-t border-slate-100 pt-2 font-medium">
                    <strong className="text-slate-900 block mb-1 uppercase tracking-wider text-[8px] font-mono">Mitigation Recommendations:</strong>
                    {getModifiedScore(selectedCell, "suitability") >= 75 ? (
                      <span className="text-emerald-700">🟢 Highly viable urban grid. Suitable for PV farm allocations, permeable foundations, or civic spaces.</span>
                    ) : getModifiedScore(selectedCell, "suitability") >= 50 ? (
                      <span className="text-amber-700">🟡 Transition zone. Suggest immediate afforestation of {Math.round(85 - selectedCell.ndvi)} trees/ha and micro bioswales.</span>
                    ) : (
                      <span className="text-red-700">🔴 Critical hazard zone. Strict building codes required. Recommended as run-off basin and local wilderness refuge.</span>
                    )}
                  </div>
                </div>
              </div>
            </InfoWindow>
          )}
        </Map>
      </div>
    </div>
  );
}
