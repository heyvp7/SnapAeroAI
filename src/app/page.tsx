"use client";

import { useCallback, useEffect, useState } from "react";
import { ShieldCheck, AlertTriangle, MapPin, ChevronRight, Calendar } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { PhotoUploader } from "@/components/PhotoUploader";
import { DiagnosisCard } from "@/components/DiagnosisCard";
import { PriorityChecklist } from "@/components/PriorityChecklist";
import { HistoryTimeline } from "@/components/HistoryTimeline";
import { MobileBottomNav, type MobileTab } from "@/components/MobileBottomNav";
import {
  deleteScan,
  getAllScans,
  getPreference,
  saveScan,
  setPreference,
  toggleTaskInScan,
} from "@/lib/db";
import type { AqiData, RoomPhoto, RoomScan } from "@/lib/types";

const DEFAULT_AQI: AqiData = {
  aqi: 42,
  city: "Chennai, India",
  tempC: 29,
  humidity: 64,
  fetchStatus: "idle",
};

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export default function HomePage() {
  const [scans, setScans] = useState<RoomScan[]>([]);
  const [activeScanId, setActiveScanId] = useState<string | null>(null);
  const [photos, setPhotos] = useState<RoomPhoto[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [previewHighAqi, setPreviewHighAqi] = useState(false);
  const [aqiData, setAqiData] = useState<AqiData>(DEFAULT_AQI);
  const [roomName, setRoomName] = useState("Living Room");
  const [mobileTab, setMobileTab] = useState<MobileTab>("dashboard");
  const [dbLoaded, setDbLoaded] = useState(false);

  // ── Live AQI fetch ──────────────────────────────────────────────────────────
  const fetchAqi = useCallback(
    async (params: { lat: number; lon: number } | { city: string }) => {
      setAqiData((prev) => ({ ...prev, fetchStatus: "loading", errorMessage: undefined }));
      try {
        const qs =
          "lat" in params
            ? `lat=${params.lat}&lon=${params.lon}`
            : `city=${encodeURIComponent(params.city)}`;
        const res = await fetch(`/api/aqi?${qs}`);
        const json = await res.json();
        if (!res.ok) {
          setAqiData((prev) => ({
            ...prev,
            fetchStatus: "error",
            errorMessage: json.error ?? "Failed to fetch AQI",
          }));
          return;
        }
        setAqiData({
          aqi: json.aqi,
          city: json.city,
          tempC: json.tempC,
          humidity: json.humidity,
          pm2_5: json.pm2_5,
          pm10: json.pm10,
          canOpenWindows: json.canOpenWindows,
          category: json.category,
          ventilationAdvice: json.ventilationAdvice,
          lat: json.lat,
          lon: json.lon,
          fetchStatus: "ok",
        });
        await setPreference("city", json.city);
      } catch {
        setAqiData((prev) => ({
          ...prev,
          fetchStatus: "error",
          errorMessage: "Network error",
        }));
      }
    },
    []
  );

  // Load persisted scans & preferences from IndexedDB on mount
  useEffect(() => {
    let mounted = true;
    async function hydrate() {
      const [savedScans, savedCity, savedRoom] = await Promise.all([
        getAllScans(),
        getPreference("city"),
        getPreference("roomName"),
      ]);
      if (!mounted) return;
      setScans(savedScans);
      if (savedScans.length > 0) {
        setActiveScanId(savedScans[0].id);
      }
      if (savedCity) {
        setAqiData((prev) => ({ ...prev, city: savedCity }));
        // Auto-fetch live AQI for the saved city on startup
        fetchAqi({ city: savedCity }).catch(() => {});
      }
      if (savedRoom) {
        setRoomName(savedRoom);
      }
      setDbLoaded(true);
    }
    hydrate();
    return () => {
      mounted = false;
    };
  // fetchAqi is stable (useCallback with no deps)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeScan = scans.find((s) => s.id === activeScanId) ?? null;

  const handleChangeCity = async (city: string) => {
    setAqiData((prev) => ({ ...prev, city }));
    await setPreference("city", city);
    await fetchAqi({ city });
  };

  const handleChangeRoom = async (room: string) => {
    setRoomName(room);
    await setPreference("roomName", room);
  };

  const handleAddPhotos = async (fileList: FileList) => {
    const remaining = 5 - photos.length;
    if (remaining <= 0) return;
    const files = Array.from(fileList).slice(0, remaining);
    const newPhotos: RoomPhoto[] = await Promise.all(
      files.map(async (file, idx) => ({
        id: `${Date.now()}-${idx}`,
        name: file.name,
        label: file.name.replace(/\.[^/.]+$/, "").slice(0, 22) || `Room Photo ${photos.length + idx + 1}`,
        dataUrl: await readFileAsDataUrl(file),
      }))
    );
    setPhotos((prev) => [...prev, ...newPhotos]);
  };

  const handleRemovePhoto = (id: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  };

  const handleAnalyze = async () => {
    if (photos.length === 0 || isAnalyzing) return;
    setIsAnalyzing(true);
    setMobileTab("dashboard");

    await new Promise((r) => setTimeout(r, 900));

    const now = Date.now();
    const score = Math.min(92, Math.max(48, 52 + photos.length * 6));
    const newScan: RoomScan = {
      id: `scan-${now}`,
      dateLabel: "Today",
      createdAt: now,
      roomName,
      score,
      potentialScore: Math.min(98, score + 24),
      statusLabel: score >= 75 ? "Good" : "Needs Attention",
      diagnosisTitle:
        score >= 75
          ? "Optimal Air & Surface Hygiene"
          : "Needs Attention: Dust & Odor Traps Detected",
      diagnosisSummary: `Analyzed ${photos.length} photo${photos.length > 1 ? "s" : ""} in ${roomName}. Detected localized moisture and fine dust accumulation near corners and vents.`,
      photos,
      tasks: [
        {
          id: `t-${now}-1`,
          title: "Wash damp dishes & wipe sink basin",
          detail: "Moisture & bacteria trigger VOCs",
          duration: "~15m",
          priority: "High",
          completed: false,
        },
        {
          id: `t-${now}-2`,
          title: "Pick up textiles & clutter from floor",
          detail: "Traps dust mites & restricts airflow",
          duration: "~10m",
          priority: "Medium",
          completed: false,
        },
        {
          id: `t-${now}-3`,
          title: "Wipe dusty fan blades & air vents",
          detail: "Restores laminar clean circulation",
          duration: "~5m",
          priority: "Low",
          completed: false,
        },
        {
          id: `t-${now}-4`,
          title: "Open window for 15 mins cross-ventilation",
          detail: "Accelerates indoor air flush",
          duration: "~15m",
          priority: "Medium",
          completed: false,
        },
      ],
    };

    await saveScan(newScan);
    setScans((prev) => [newScan, ...prev]);
    setActiveScanId(newScan.id);
    setPhotos([]);
    setIsAnalyzing(false);
  };

  const handleToggleTask = async (taskId: string) => {
    if (!activeScan) return;
    const updated = await toggleTaskInScan(activeScan.id, taskId);
    if (updated) {
      setScans((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    }
  };

  const handleDeleteScan = async (scanId: string) => {
    await deleteScan(scanId);
    setScans((prev) => {
      const next = prev.filter((s) => s.id !== scanId);
      if (activeScanId === scanId) {
        setActiveScanId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const effectiveAqi = previewHighAqi ? 165 : aqiData.aqi;
  const isHighAqi = effectiveAqi >= 150;

  return (
    <div className="min-h-screen bg-[#faf8ff] pb-20 md:pb-10">
      <TopBar
        aqiData={aqiData}
        previewHighAqi={previewHighAqi}
        onTogglePreviewAqi={() => setPreviewHighAqi((v) => !v)}
        onChangeCity={handleChangeCity}
        onRequestAqi={fetchAqi}
        roomName={roomName}
        onChangeRoom={handleChangeRoom}
      />

      <main className="mx-auto max-w-7xl px-4 py-5 md:px-6 md:py-7">
        {/* Mobile AQI & Window Safety Card */}
        <section className="mb-4 rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-[0_4px_16px_-2px_rgba(15,23,42,0.04)] md:hidden">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${
                isHighAqi
                  ? "bg-[#ffdad6] text-[#93000a]"
                  : "bg-[#6cf8bb]/60 text-[#005236]"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isHighAqi ? "bg-[#ba1a1a]" : "bg-[#006c49]"
                }`}
              />
              AQI {effectiveAqi} · {aqiData.category ?? (isHighAqi ? "Unhealthy" : "Good")}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#3e4850]">
              <MapPin className="h-3.5 w-3.5 text-[#006591]" />
              <span className="max-w-[120px] truncate">{aqiData.city}</span>
            </span>
            <span className="text-xs text-[#64748b] tabular-nums">
              {aqiData.tempC}°C · {aqiData.humidity}% RH
            </span>
          </div>

          {aqiData.pm2_5 !== undefined && (
            <div className="mt-1.5 text-[11px] text-[#64748b]">
              PM2.5 {aqiData.pm2_5} µg/m³ · PM10 {aqiData.pm10} µg/m³
            </div>
          )}

          <div
            className={`mt-3 flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium ${
              isHighAqi
                ? "bg-[#fff5f5] text-[#93000a]"
                : "bg-[#f0fdf4] text-[#005236]"
            }`}
          >
            {isHighAqi ? (
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#ba1a1a]" />
            ) : (
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#006c49]" />
            )}
            <span>
              {previewHighAqi
                ? "Keep windows closed — High AQI preview active"
                : aqiData.ventilationAdvice
                  ?? (isHighAqi ? "Keep windows closed — high outdoor PM2.5" : "Safe to open windows for natural ventilation")}
            </span>
          </div>
        </section>

        {/* Desktop 12-col Grid / Mobile Tabbed Views */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Main Column */}
          <div className="space-y-6 lg:col-span-8">
            <div className={mobileTab === "dashboard" || mobileTab === "scan" ? "block" : "hidden md:block"}>
              <PhotoUploader
                photos={photos}
                onAddPhotos={handleAddPhotos}
                onRemovePhoto={handleRemovePhoto}
                onAnalyze={handleAnalyze}
                isAnalyzing={isAnalyzing}
              />
            </div>

            <div className={mobileTab === "dashboard" ? "block" : "hidden md:block"}>
              <DiagnosisCard scan={activeScan} isAnalyzing={isAnalyzing} />
            </div>

            <div className={mobileTab === "dashboard" ? "block" : "hidden md:block"}>
              <PriorityChecklist
                tasks={activeScan?.tasks ?? []}
                onToggleTask={handleToggleTask}
              />
            </div>

            {/* Mobile Recent Trend Link */}
            {mobileTab === "dashboard" && scans.length > 0 && (
              <button
                type="button"
                onClick={() => setMobileTab("history")}
                className="flex w-full items-center justify-between rounded-2xl border border-[#e2e8f0] bg-white px-4 py-3 text-left shadow-sm md:hidden"
              >
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-[#006591]" />
                  <div>
                    <p className="text-[10px] font-semibold tracking-wider text-[#006591] uppercase">
                      Recent Trend
                    </p>
                    <p className="text-xs font-semibold text-[#131b2e] tabular-nums">
                      {scans[0].dateLabel} {scans[0].score}/100 · {scans.length} saved scan{scans.length > 1 ? "s" : ""}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#006591]">
                  History <ChevronRight className="h-4 w-4" />
                </span>
              </button>
            )}

            {/* Mobile Settings Tab */}
            {mobileTab === "settings" && (
              <section className="rounded-2xl border border-[#e2e8f0] bg-white p-5 shadow-sm md:hidden">
                <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold text-[#131b2e]">
                  Settings & Preferences
                </h2>
                <div className="mt-4 space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[#3e4850]">
                      City / Location
                    </label>
                    <select
                      value={aqiData.city}
                      onChange={(e) => fetchAqi({ city: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 py-2 text-sm text-[#131b2e]"
                    >
                      <option value="Chennai, India">Chennai, India</option>
                      <option value="Bengaluru, India">Bengaluru, India</option>
                      <option value="Mumbai, India">Mumbai, India</option>
                      <option value="New Delhi, India">New Delhi, India</option>
                      <option value="Hyderabad, India">Hyderabad, India</option>
                      <option value="Kolkata, India">Kolkata, India</option>
                    </select>
                    {aqiData.fetchStatus === "loading" && (
                      <p className="mt-1 text-xs text-[#006591]">Fetching live AQI…</p>
                    )}
                    {aqiData.fetchStatus === "error" && aqiData.errorMessage && (
                      <p className="mt-1 text-xs text-[#93000a]">{aqiData.errorMessage}</p>
                    )}
                    {aqiData.fetchStatus === "ok" && (
                      <p className="mt-1 text-xs text-[#006c49]">
                        Live AQI: {aqiData.aqi} · PM2.5 {aqiData.pm2_5} · PM10 {aqiData.pm10}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3">
                    <span className="text-sm font-medium text-[#131b2e]">
                      Preview High AQI (165)
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewHighAqi((v) => !v)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        previewHighAqi
                          ? "bg-[#ba1a1a] text-white"
                          : "bg-[#e2e7ff] text-[#006591]"
                      }`}
                    >
                      {previewHighAqi ? "Active" : "Off"}
                    </button>
                  </div>
                  <p className="text-xs text-[#64748b]">
                    IndexedDB status: {dbLoaded ? "Connected (snapaero-ai-db)" : "Connecting..."}
                  </p>
                </div>
              </section>
            )}
          </div>

          {/* Right Sidebar: Timeline */}
          <div
            className={`lg:col-span-4 ${
              mobileTab === "history" ? "block" : "hidden lg:block"
            }`}
          >
            <HistoryTimeline
              scans={scans}
              activeScanId={activeScanId}
              onSelectScan={(id) => {
                setActiveScanId(id);
                setMobileTab("dashboard");
              }}
              onDeleteScan={handleDeleteScan}
            />
          </div>
        </div>
      </main>

      <MobileBottomNav activeTab={mobileTab} onChangeTab={setMobileTab} />
    </div>
  );
}
