import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));

// Initialize Google Gemini SDK lazily
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// REST API Endpoints

// 1. Health check & configuration
app.get("/api/config", (req, res) => {
  res.json({
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    hasMapsKey: Boolean(process.env.GOOGLE_MAPS_PLATFORM_KEY),
    mapsApiKey: process.env.GOOGLE_MAPS_PLATFORM_KEY || "",
  });
});

// 2. AI Copilot endpoint with Grounding (Maps or Search)
app.post("/api/gemini/copilot", async (req, res) => {
  const aiClient = getGeminiClient();
  if (!aiClient) {
    return res.status(400).json({
      error: "Gemini API key is not configured. Please add GEMINI_API_KEY to your secrets.",
    });
  }

  const { message, tool, location, systemInstruction, history } = req.body;

  try {
    // Build tools and toolConfig based on grounding request
    const tools: any[] = [];
    let toolConfig: any = undefined;

    if (tool === "search") {
      tools.push({ googleSearch: {} });
    } else if (tool === "maps") {
      tools.push({ googleMaps: {} });
      if (location && typeof location.lat === "number" && typeof location.lng === "number") {
        toolConfig = {
          retrievalConfig: {
            latLng: {
              latitude: location.lat,
              longitude: location.lng,
            },
          },
        };
      }
    }

    // Call Gemini API
    const response = await aiClient.models.generateContent({
      model: "gemini-3.5-flash",
      contents: message,
      config: {
        systemInstruction: systemInstruction || "You are IRA, an intelligent geospatial resource architect. Assist the user with advanced urban planning, climate resilience, and spatial intelligence.",
        tools: tools.length > 0 ? tools : undefined,
        toolConfig: toolConfig,
      },
    });

    const text = response.text;
    const groundingMetadata = response.candidates?.[0]?.groundingMetadata || null;

    res.json({
      text,
      groundingMetadata,
    });
  } catch (error: any) {
    console.error("Gemini Copilot Error:", error);
    res.status(500).json({
      error: error.message || "An error occurred while generating content with Gemini.",
    });
  }
});

// 3. AI Report Generator
app.post("/api/gemini/report", async (req, res) => {
  const aiClient = getGeminiClient();
  if (!aiClient) {
    return res.status(400).json({
      error: "Gemini API key is not configured.",
    });
  }

  const { title, regionName, layers, criteria } = req.body;

  try {
    const prompt = `Generate a highly concise, easily scannable Executive Geospatial & Climate Risk Report for the region: "${regionName}".
    Title: "${title || "Urban Resilience Analysis"}"
    Active GIS Layers:
    ${layers.map((l: any) => `- ${l.name} (${l.category}): Weight = ${l.weight || "N/A"}`).join("\n")}
    
    Analysis parameters:
    - Sustainability Criteria: ${criteria || "Optimizing EV infrastructure, green spaces, and minimizing flood vulnerabilities."}

    Keep the report extremely direct, structured, and easy to read. Organize with bold headers, bullet points, and clean data tables. Avoid overly wordy paragraphs.
    
    Include these exact sections:
    1. 📊 Executive Matrix: A summary markdown table of layers, active weights, and calculated sector risk levels (High/Medium/Low).
    2. 🔍 Core Vulnerability Assessment: Exactly 3 crisp bullet points highlighting primary natural hazard hotspots and climate sensitivities.
    3. 🏗️ MCDA Planning Strategy: Exactly 3 highly actionable, specific urban zoning and infrastructure recommendations.
    4. ⏱️ 3-Step Chronological Action Plan: A simple markdown table of phase timelines, actions, and milestones.
    
    Strict limit of 300 words total. Maximize use of lists, bold keywords, and clean Markdown tables for ultra-fast comprehension.`;

    const response = await aiClient.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are the Lead Urban Planner and Environmental Scientist at IRA. You generate highly compact, data-backed feasibility reports utilizing markdown tables and lists.",
      },
    });

    res.json({ report: response.text });
  } catch (error: any) {
    console.error("Gemini Report Error:", error);
    res.status(500).json({ error: error.message || "Failed to generate report." });
  }
});

// 4. Spatial Suitability MCDA Calculation
// Generates weighted overlay grid coordinates for visualization (Heatmap or Grid markers)
app.post("/api/spatial/suitability", (req, res) => {
  const { boundary, layers } = req.body;
  
  // Default coordinates (e.g., center of boundary or San Francisco)
  const centerLat = boundary?.lat || 37.774929;
  const centerLng = boundary?.lng || -122.419416;
  const size = 0.05; // ~5km grid coverage
  const resolution = 15; // 15x15 grid of points
  
  const results = [];
  
  // Simple simulation of weighted MCDA overlay calculations
  // In a production GIS app, this is calculated by raster cell operations.
  // We model it using a noise-seeded spatial layout affected by the active layers' weights.
  for (let i = 0; i < resolution; i++) {
    for (let j = 0; j < resolution; j++) {
      const pointLat = centerLat - size/2 + (i / resolution) * size;
      const pointLng = centerLng - size/2 + (j / resolution) * size;
      
      // Calculate a base suitability score between 0 and 100
      let score = 50;
      
      // Simulate layer influences
      layers.forEach((layer: any) => {
        const weight = Number(layer.weight || 0);
        if (weight === 0) return;
        
        // Use mathematical fields to simulate diverse dataset layers
        if (layer.id === "nd_vegetation") {
          // Green space: clusters in center-northwest
          const dist = Math.sqrt(Math.pow(pointLat - (centerLat + 0.01), 2) + Math.pow(pointLng - (centerLng - 0.012), 2));
          const coverageVal = Math.max(0, 1 - dist * 30) * 100;
          score += (coverageVal - 40) * (weight / 100);
        } else if (layer.id === "flood_vulnerability") {
          // Rivers / lowlands: clusters in southeast and valley line
          const lowlands = Math.sin(pointLat * 300) * Math.cos(pointLng * 300);
          const floodVal = Math.max(0, (lowlands + 1) / 2) * 100;
          // High flood risk decreases suitability if target is development
          score -= (floodVal - 30) * (weight / 100);
        } else if (layer.id === "population_density") {
          // Centered density
          const dist = Math.sqrt(Math.pow(pointLat - centerLat, 2) + Math.pow(pointLng - centerLng, 2));
          const densityVal = Math.max(0, 1 - dist * 25) * 100;
          score += (densityVal - 50) * (weight / 100);
        } else if (layer.id === "air_quality") {
          // Eastward industrial pollution / poorer air quality
          const airVal = Math.max(10, 100 - (pointLng - centerLng + 0.03) * 800);
          score += (airVal - 60) * (weight / 100);
        } else if (layer.id === "land_temp") {
          // Urban Heat Island effect: higher in built-up center, lower in parks
          const heatVal = 70 + (1 - Math.sqrt(Math.pow(pointLat - centerLat, 2) + Math.pow(pointLng - centerLng, 2)) * 10) * 30;
          score -= (heatVal - 80) * (weight / 100);
        } else {
          // Fallback generic pattern
          const value = Math.sin(pointLat * 500 + pointLng * 500) * 50 + 50;
          score += (value - 50) * (weight / 100);
        }
      });
      
      // Bound the final suitability score
      const finalScore = Math.min(100, Math.max(0, Math.round(score)));
      
      results.push({
        lat: Number(pointLat.toFixed(6)),
        lng: Number(pointLng.toFixed(6)),
        weight: finalScore, // Used by Heatmap layer or grid visualizer
        score: finalScore,
      });
    }
  }
  
  res.json({
    points: results,
    metrics: {
      averageSuitability: Math.round(results.reduce((acc, p) => acc + p.score, 0) / results.length),
      highSuitabilityAreas: results.filter(p => p.score >= 75).length,
      criticalRiskPoints: results.filter(p => p.score <= 30).length,
    }
  });
});

// Vite Middleware for Development/Production handling
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`IRA (Intelligent Resource Architecture) Server listening on port ${PORT}`);
  });
}

startServer();
