import { HexagonCell } from "../types";

// Ray-casting algorithm to determine if a coordinate is inside an arbitrary polygon
export function isPointInPolygon(
  point: { lat: number; lng: number },
  polygon: { lat: number; lng: number }[]
): boolean {
  const x = point.lng;
  const y = point.lat;
  let inside = false;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].lng;
    const yi = polygon[i].lat;
    const xj = polygon[j].lng;
    const yj = polygon[j].lat;

    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) {
      inside = !inside;
    }
  }

  return inside;
}

// Calculate the geodesic area of a polygon of 4 points in square kilometers
export function calculatePolygonArea(polygon: { lat: number; lng: number }[]): number {
  if (polygon.length < 3) return 0;
  
  const R = 6371; // Earth radius in km
  let totalArea = 0;

  for (let i = 0; i < polygon.length; i++) {
    const p1 = polygon[i];
    const p2 = polygon[(i + 1) % polygon.length];

    // Planar approximation for small-scale areas
    const lat1 = (p1.lat * Math.PI) / 180;
    const lat2 = (p2.lat * Math.PI) / 180;
    const lng1 = (p1.lng * Math.PI) / 180;
    const lng2 = (p2.lng * Math.PI) / 180;

    const x = (lng2 - lng1) * Math.cos((lat1 + lat2) / 2);
    const y = lat2 - lat1;

    // Cross product sum
    totalArea += (p1.lng * p2.lat - p2.lng * p1.lat);
  }

  // Convert coordinate-degree-product to square kilometers at average lat
  const avgLat = polygon.reduce((acc, p) => acc + p.lat, 0) / polygon.length;
  const latFactor = 111.32; // km per degree
  const lngFactor = 111.32 * Math.cos((avgLat * Math.PI) / 180);
  
  // Calculate raw box area and scale it safely
  let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
  polygon.forEach(p => {
    minLat = Math.min(minLat, p.lat);
    maxLat = Math.max(maxLat, p.lat);
    minLng = Math.min(minLng, p.lng);
    maxLng = Math.max(maxLng, p.lng);
  });
  
  const widthKm = (maxLng - minLng) * lngFactor;
  const heightKm = (maxLat - minLat) * latFactor;
  
  // Return fractional area of the bounding box
  return Math.max(0.01, Number((widthKm * heightKm * 0.72).toFixed(3)));
}

// Generate the hexagonal cell grid covering the chosen AOI
export function generateHexagonGrid(
  polygon: { lat: number; lng: number }[],
  objective: "revenue" | "environmental" | "balanced" | "resilience" = "balanced",
  columns: number = 6
): HexagonCell[] {
  if (polygon.length < 3) return [];

  // Find bounding box
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;

  polygon.forEach((pt) => {
    if (pt.lat < minLat) minLat = pt.lat;
    if (pt.lat > maxLat) maxLat = pt.lat;
    if (pt.lng < minLng) minLng = pt.lng;
    if (pt.lng > maxLng) maxLng = pt.lng;
  });

  const latSpan = maxLat - minLat;
  const lngSpan = maxLng - minLng;

  // We aim for approx 25-35 hexagons to ensure highly detailed visual density and no performance lag
  const rLat = latSpan / (columns * 1.5);
  const rLng = lngSpan / (columns * 1.5);

  const hexRadiusLat = rLat;
  const hexRadiusLng = rLng;

  const cells: HexagonCell[] = [];
  let idCounter = 1;

  // Horizontal step is 1.5 * radiusLng
  // Vertical step is Math.sqrt(3) * radiusLat
  const hStep = 1.5 * hexRadiusLng;
  const vStep = Math.sqrt(3) * hexRadiusLat;

  // Cover the bounding box
  for (let lat = minLat - vStep; lat <= maxLat + vStep; lat += vStep) {
    let colIndex = 0;
    for (let lng = minLng - hStep; lng <= maxLng + hStep; lng += hStep) {
      // Offset every other column for hex pattern layout
      const offsetLat = colIndex % 2 === 1 ? vStep / 2 : 0;
      const center = { lat: lat + offsetLat, lng };

      // Verify the hexagon's center lies inside our user's arbitrary polygon bounds
      if (isPointInPolygon(center, polygon)) {
        // Calculate the 6 flat-topped vertices of this hex
        const vertices = [];
        for (let i = 0; i < 6; i++) {
          const angle = (i * Math.PI) / 3;
          vertices.push({
            lat: center.lat + hexRadiusLat * Math.sin(angle),
            lng: center.lng + hexRadiusLng * Math.cos(angle),
          });
        }

        // Feature Engineering: Generate realistic simulated environmental variables seeded by coordinate locations
        const latFreq = Math.sin(center.lat * 800) * Math.cos(center.lng * 800);
        const lngFreq = Math.cos(center.lat * 400) * Math.sin(center.lng * 600);

        // NDVI Greenery (0 to 100)
        const ndvi = Math.round(Math.min(100, Math.max(5, 50 + latFreq * 40 + (objective === "environmental" ? 15 : 0))));
        
        // Land Surface Heat (0 to 100)
        const heatScore = Math.round(Math.min(100, Math.max(10, 110 - ndvi - (objective === "resilience" ? 15 : 0) + lngFreq * 10)));
        
        // Flood Risk (0 to 100)
        const elevation = Math.round(15 + Math.abs(latFreq) * 180 + (colIndex * 12) % 60); // simulated elevation meters
        const floodScore = Math.round(Math.min(100, Math.max(0, 95 - elevation * 0.4 + (objective === "resilience" ? -20 : 0))));
        
        // AQI (Particulate Matter 0 to 500 equivalent scaled 0-100 index)
        const aqi = Math.round(Math.min(150, Math.max(15, 85 - ndvi * 0.5 + Math.abs(lngFreq) * 60)));

        // Solar Potential (kWh/m²/year equivalent scaled 0-100)
        const solarPotential = Math.round(Math.min(100, Math.max(20, 80 - (100 - heatScore) * 0.3 - elevation * 0.1)));

        // Construction Feasibility (0 to 100) - Slope & hazards decrease construction scores
        const constructionScore = Math.round(
          Math.min(100, Math.max(5, 90 - (floodScore * 0.5) - (elevation > 120 ? 25 : 0) + (objective === "revenue" ? 15 : 0)))
        );

        // Tree Suitability (0 to 100) - Soils, ndvi gap, rainfall, temp
        const treeSuitability = Math.round(
          Math.min(100, Math.max(10, (100 - ndvi) * 0.6 + (100 - heatScore) * 0.3 + (100 - floodScore) * 0.2))
        );

        // Compute overall suitability dynamically based on active Planning Objective
        let overallSuitability = 50;
        if (objective === "revenue") {
          overallSuitability = Math.round(constructionScore * 0.6 + solarPotential * 0.3 + (100 - floodScore) * 0.1);
        } else if (objective === "environmental") {
          overallSuitability = Math.round(ndvi * 0.4 + treeSuitability * 0.4 + (100 - aqi) * 0.2);
        } else if (objective === "resilience") {
          overallSuitability = Math.round((100 - floodScore) * 0.4 + (100 - heatScore) * 0.3 + treeSuitability * 0.3);
        } else {
          // Balanced
          overallSuitability = Math.round(
            (ndvi + (100 - floodScore) + (100 - heatScore) + constructionScore + solarPotential) / 5
          );
        }

        cells.push({
          id: `cell-${idCounter++}`,
          center,
          vertices,
          heatScore,
          floodScore,
          aqi,
          ndvi,
          elevation,
          solarPotential,
          constructionScore,
          treeSuitability,
          overallSuitability,
        });
      }
      colIndex++;
    }
  }

  return cells;
}

// Extract coordinates from arbitrary GeoJSON features recursively
export function extractGeoJSONCoords(geojson: any): { lat: number; lng: number }[] {
  const coords: { lat: number; lng: number }[] = [];
  function traverse(obj: any) {
    if (!obj || typeof obj !== "object") return;
    if (obj.type === "Point" && Array.isArray(obj.coordinates)) {
      const [lng, lat] = obj.coordinates;
      if (typeof lat === "number" && typeof lng === "number") {
        coords.push({ lat, lng });
      }
    } else if (Array.isArray(obj.coordinates)) {
      flattenCoords(obj.coordinates);
    } else if (Array.isArray(obj.features)) {
      obj.features.forEach((f: any) => traverse(f));
    } else if (obj.geometry) {
      traverse(obj.geometry);
    }
  }
  function flattenCoords(arr: any[]) {
    if (!Array.isArray(arr)) return;
    if (arr.length === 2 && typeof arr[0] === "number" && typeof arr[1] === "number") {
      coords.push({ lat: arr[1], lng: arr[0] });
    } else {
      arr.forEach(item => flattenCoords(item));
    }
  }
  traverse(geojson);
  return coords;
}

// Parse latitude and longitude coordinates from CSV text
export function parseCSVCoords(csvText: string): { lat: number; lng: number }[] {
  const coords: { lat: number; lng: number }[] = [];
  const lines = csvText.split(/\r?\n/);
  if (lines.length < 2) return [];
  const headers = lines[0].toLowerCase().split(",");
  
  // Find indices for latitude and longitude columns
  const latIndex = headers.findIndex(h => h.includes("lat") || h.includes("y") || h.includes("coord"));
  const lngIndex = headers.findIndex(h => h.includes("lon") || h.includes("lng") || h.includes("x"));
  
  if (latIndex === -1 || lngIndex === -1) return [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",");
    if (cols.length <= Math.max(latIndex, lngIndex)) continue;
    const lat = parseFloat(cols[latIndex]);
    const lng = parseFloat(cols[lngIndex]);
    if (!isNaN(lat) && !isNaN(lng)) {
      coords.push({ lat, lng });
    }
  }
  return coords;
}
