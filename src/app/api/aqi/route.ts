import { NextResponse, type NextRequest } from "next/server";

// ─── Helpers ────────────────────────────────────────────────────────────────

function aqiCategory(usAqi: number): string {
  if (usAqi <= 50) return "Good";
  if (usAqi <= 100) return "Moderate";
  if (usAqi <= 150) return "Unhealthy for Sensitive Groups";
  if (usAqi <= 200) return "Unhealthy";
  if (usAqi <= 300) return "Very Unhealthy";
  return "Hazardous";
}

function ventilationAdvice(usAqi: number, canOpen: boolean): string {
  if (canOpen) {
    if (usAqi <= 50) return "Air quality is excellent — open windows for fresh airflow.";
    return "Air quality is acceptable — brief ventilation is fine.";
  }
  if (usAqi <= 150) return "Sensitive groups should keep windows closed. Others may ventilate briefly.";
  if (usAqi <= 200) return "Keep windows closed — outdoor PM2.5 is unhealthy. Use air purifier.";
  return "Keep all windows shut and avoid outdoor exposure. Run air purifier on max.";
}

// ─── Geocoding (Open-Meteo forward) ─────────────────────────────────────────

interface GeoResult {
  lat: number;
  lon: number;
  displayName: string;
}

async function geocodeCity(city: string): Promise<GeoResult | null> {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", city);
  url.searchParams.set("count", "1");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");

  const res = await fetch(url.toString(), { next: { revalidate: 3600 } });
  if (!res.ok) return null;

  const data = (await res.json()) as {
    results?: Array<{
      latitude: number;
      longitude: number;
      name: string;
      admin1?: string;
      country?: string;
    }>;
  };

  const r = data.results?.[0];
  if (!r) return null;

  const displayName = [r.name, r.admin1, r.country].filter(Boolean).join(", ");
  return { lat: r.latitude, lon: r.longitude, displayName };
}

// ─── Reverse Geocoding (Nominatim / OpenStreetMap) ───────────────────────────
// Converts a lat/lon pair to a human-readable city name.

async function reverseGeocode(lat: number, lon: number): Promise<string | null> {
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lon));
  url.searchParams.set("format", "json");
  url.searchParams.set("zoom", "10"); // city-level granularity

  const res = await fetch(url.toString(), {
    headers: {
      // Nominatim requires a descriptive User-Agent
      "User-Agent": "SnapAeroAI/1.0 (urban-air-quality-assistant)",
    },
    next: { revalidate: 86400 }, // city name rarely changes — cache 24h
  });

  if (!res.ok) return null;

  const data = (await res.json()) as {
    address?: {
      city?: string;
      town?: string;
      village?: string;
      county?: string;
      state?: string;
      country?: string;
    };
    display_name?: string;
  };

  const a = data.address;
  if (!a) return data.display_name ?? null;

  // Build "City, State, Country" — use the most specific locality available
  const locality = a.city ?? a.town ?? a.village ?? a.county;
  const parts = [locality, a.state, a.country].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : (data.display_name ?? null);
}

// ─── Air Quality (Open-Meteo) ────────────────────────────────────────────────

interface AqiApiResponse {
  aqi: number;
  pm2_5: number;
  pm10: number;
  tempC: number;
  humidity: number;
  canOpenWindows: boolean;
  category: string;
  ventilationAdvice: string;
  city: string;
  lat: number;
  lon: number;
}

async function fetchAirQuality(lat: number, lon: number, city: string): Promise<AqiApiResponse> {
  // Fetch AQI + weather in parallel
  const [aqiRes, weatherRes] = await Promise.all([
    fetch(
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi,pm2_5,pm10&timezone=auto`,
      { next: { revalidate: 1800 } }
    ),
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m&timezone=auto`,
      { next: { revalidate: 1800 } }
    ),
  ]);

  if (!aqiRes.ok) {
    throw new Error(`AQI API error: ${aqiRes.status}`);
  }

  const aqiJson = (await aqiRes.json()) as {
    current?: { us_aqi?: number; pm2_5?: number; pm10?: number };
  };

  const usAqi = aqiJson.current?.us_aqi ?? 0;
  const pm2_5 = aqiJson.current?.pm2_5 ?? 0;
  const pm10 = aqiJson.current?.pm10 ?? 0;

  let tempC = 25;
  let humidity = 50;
  if (weatherRes.ok) {
    const weatherJson = (await weatherRes.json()) as {
      current?: { temperature_2m?: number; relative_humidity_2m?: number };
    };
    tempC = Math.round(weatherJson.current?.temperature_2m ?? 25);
    humidity = Math.round(weatherJson.current?.relative_humidity_2m ?? 50);
  }

  const canOpenWindows = usAqi < 100;
  const category = aqiCategory(usAqi);
  const advice = ventilationAdvice(usAqi, canOpenWindows);

  return {
    aqi: Math.round(usAqi),
    pm2_5: Math.round(pm2_5 * 10) / 10,
    pm10: Math.round(pm10 * 10) / 10,
    tempC,
    humidity,
    canOpenWindows,
    category,
    ventilationAdvice: advice,
    city,
    lat,
    lon,
  };
}

// ─── Route Handler ───────────────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const latParam = searchParams.get("lat");
  const lonParam = searchParams.get("lon");
  const cityParam = searchParams.get("city");

  try {
    // --- Coordinates path ---
    if (latParam && lonParam) {
      const lat = parseFloat(latParam);
      const lon = parseFloat(lonParam);
      if (isNaN(lat) || isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
        return NextResponse.json({ error: "Invalid coordinates" }, { status: 400 });
      }
      // Try reverse-geocode the display name, fall back to coords
      let displayName = `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
      try {
        const resolved = await reverseGeocode(lat, lon);
        if (resolved) displayName = resolved;
      } catch {
        // non-fatal
      }
      const data = await fetchAirQuality(lat, lon, displayName);
      return NextResponse.json(data);
    }

    // --- City name path ---
    if (cityParam && cityParam.trim().length > 0) {
      const geo = await geocodeCity(cityParam.trim());
      if (!geo) {
        return NextResponse.json({ error: `City not found: "${cityParam}"` }, { status: 404 });
      }
      const data = await fetchAirQuality(geo.lat, geo.lon, geo.displayName);
      return NextResponse.json(data);
    }

    return NextResponse.json(
      { error: "Provide ?lat=&lon= or ?city= query parameters" },
      { status: 400 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
