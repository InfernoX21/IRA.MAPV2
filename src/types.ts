export interface GISLayer {
  id: string;
  name: string;
  category: "Environmental" | "Disaster" | "Urban Planning" | "Socioeconomic" | "Infrastructure" | "Custom Datasets";
  visible: boolean;
  opacity: number;
  weight: number; // For Multi-Criteria Decision Analysis (MCDA) weight overlay
  color: string;
  description: string;
  metadata?: string;
  legend?: { label: string; color: string }[];
  customCoordinates?: { lat: number; lng: number }[];
}

export interface CopilotMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
  timestamp: string;
  groundingMetadata?: {
    groundingChunks?: {
      web?: { uri: string; title: string };
      maps?: {
        uri: string;
        title: string;
        placeAnswerSources?: {
          reviewSnippets?: { text: string }[];
        };
      };
    }[];
  };
}

export interface SuitabilityPoint {
  lat: number;
  lng: number;
  weight: number;
  score: number;
}

export interface Project {
  id: string;
  name: string;
  regionName: string;
  description: string;
  center: { lat: number; lng: number };
  zoom: number;
  created: string;
  status: "Active" | "Draft" | "Archived";
}

export interface GISDataset {
  id: string;
  name: string;
  type: "GeoJSON" | "KML" | "Shapefile" | "CSV" | "GeoTIFF";
  size: string;
  uploadedAt: string;
  recordCount?: number;
}

export interface GISMetrics {
  averageSuitability: number;
  highSuitabilityAreas: number;
  criticalRiskPoints: number;
}

export type PlanningObjective = "revenue" | "environmental" | "balanced" | "resilience";

export interface HexagonCell {
  id: string;
  center: { lat: number; lng: number };
  vertices: { lat: number; lng: number }[];
  heatScore: number;
  floodScore: number;
  aqi: number;
  ndvi: number;
  elevation: number;
  solarPotential: number;
  constructionScore: number;
  treeSuitability: number;
  overallSuitability: number;
}

export interface MachineLearningReport {
  accuracy: number;
  f1Score: number;
  confusionMatrix: {
    tp: number;
    fp: number;
    tn: number;
    fn: number;
  };
  featureImportance: {
    feature: string;
    importance: number;
  }[];
}

export interface ClimateProjection {
  year: number;
  temperature: number;
  rainfall: number;
  heatIndex: number;
  floodRisk: number;
  greenCover: number;
}

