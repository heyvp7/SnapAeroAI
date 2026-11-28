"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ShieldCheck, AlertTriangle, MapPin, ChevronRight, Calendar } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { PhotoUploader } from "@/components/PhotoUploader";
import { DiagnosisCard } from "@/components/DiagnosisCard";
import { PriorityChecklist } from "@/components/PriorityChecklist";
import { HistoryTimeline } from "@/components/HistoryTimeline";
import { MobileBottomNav, type MobileTab } from "@/components/MobileBottomNav";
import { OnboardingDialog, type AqiResponse } from "@/components/OnboardingDialog";
import { SmogActionCard, type SmogActionState } from "@/components/SmogActionCard";
import {
  deleteScan,
  getAllScans,
  getCachedDailyAction,
  getPreference,
  getProfile,
  markOnboardingSeen,
  saveProfile,
  saveDailyAction,
  saveScan,
  setPreference,
  toggleTaskInScan,
} from "@/lib/db";
import { compressPhoto } from "@/lib/imageUtils";
import { formatScanDate } from "@/lib/dateUtils";
import { MAX_PHOTOS, type AnalysisResult, type AqiData, type DailyActionResult, type PendingPhoto, type RoomScan, type UserProfile, dailyActionCacheKey } from "@/lib/types";

const DEFAULT_AQI: AqiData = {
  aqi: 42,
  city: "Chennai, India",
  tempC: 29,
  humidity: 64,
  fetchStatus: "idle",
};

export default function HomePage() {
  const [scans, setScans] = useState<RoomScan[]>([]);
  const [activeScanId, setActiveScanId] = useState<string | null>(null);
  const [photos, setPhotos] = useState<PendingPhoto[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [previewHighAqi, setPreviewHighAqi] = useState(false);
  const [aqiData, setAqiData] = useState<AqiData>(DEFAULT_AQI);
  const [roomName, setRoomName] = useState("Living Room");
  const [mobileTab, setMobileTab] = useState<MobileTab>("dashboard");
  const [dbLoaded, setDbLoaded] = useState(false);
  const [profile, setProfile] = useState<UserProfile>({});
  const [showOnboarding, setShowOnboarding] = useState(false);

  const [smogAction, setSmogAction] = useState<SmogActionState>({ kind: "hidden" });
  const smogActionKeyRef = useRef<string | null>(null);

  const applyAqi = useCallback((json: AqiResponse) => {
    const j = json as unknown as AqiData;
    setAqiData({
      aqi: j.aqi,
      city: j.city,
      tempC: j.tempC,
      humidity: j.humidity,
      pm2_5: j.pm2_5,
      pm10: j.pm10,
      canOpenWindows: j.canOpenWindows,
      category: j.category,
      ventilationAdvice: j.ventilationAdvice,
      lat: j.lat,
      lon: j.lon,
      fetchStatus: "ok",
    });
  }, []);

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
        applyAqi(json);
        setProfile((prev) => ({ ...prev, city: json.city }));
        await setPreference("city", json.city);
      } catch {
        setAqiData((prev) => ({
          ...prev,
          fetchStatus: "error",
          errorMessage: "Network error",
        }));
      }
    },
    [applyAqi]
  );

  // Load persisted scans & preferences from IndexedDB on mount
  useEffect(() => {
    let mounted = true;
    async function hydrate() {
      // Read the profile first so the popup never flashes for returning users.
      // If IndexedDB is unavailable, skip the popup and let the app run.
      try {
        const saved = await getProfile();
        if (!mounted) return;
        setProfile({ city: saved.city, household: saved.household, travel: saved.travel });
        if (!saved.onboardingSeen) setShowOnboarding(true);
      } catch {
        // IndexedDB unavailable
      }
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

  // ── Today's Smog Action: runs in the background, never blocks the UI ───────
  // Needs live AQI and at least one profile choice. Cached for the day per key.
  const liveAqi = aqiData.fetchStatus === "ok" ? aqiData.aqi : null;
  useEffect(() => {
    const { household, travel } = profile;
    if (liveAqi === null || (!household && !travel)) {
      smogActionKeyRef.current = null;
      return;
    }
    const cacheKey = dailyActionCacheKey(new Date(), liveAqi, { household, travel });
    if (smogActionKeyRef.current === cacheKey) return; // already loaded or in flight
    smogActionKeyRef.current = cacheKey;

    (async () => {
      const cached = await getCachedDailyAction(cacheKey).catch(() => null);
      if (cached) {
        if (smogActionKeyRef.current === cacheKey) setSmogAction({ kind: "ready", actions: cached.actions });
        return;
      }
      setSmogAction({ kind: "loading" });
      try {
        const res = await fetch("/api/daily-action", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ aqi: liveAqi, household, travel }),
        });
        if (res.status === 503) {
          // Every model was busy: say so, and try again on the next reload or change
          if (smogActionKeyRef.current === cacheKey) {
            smogActionKeyRef.current = null;
            setSmogAction({ kind: "unavailable" });
          }
          return;
        }
        if (!res.ok) throw new Error();
        const result = (await res.json()) as DailyActionResult;
        if (smogActionKeyRef.current !== cacheKey) return; // profile or AQI changed meanwhile
        setSmogAction({ kind: "ready", actions: result.actions });
        await saveDailyAction({ ...result, cacheKey }).catch(() => {});
      } catch {
        // On failure the card stays hidden; allow a retry on the next change or reload
        if (smogActionKeyRef.current === cacheKey) {
          smogActionKeyRef.current = null;
          setSmogAction({ kind: "hidden" });
        }
      }
    })();
  }, [liveAqi, profile]);

  const activeScan = scans.find((s) => s.id === activeScanId) ?? null;

  const handleChangeCity = async (city: string) => {
    setAqiData((prev) => ({ ...prev, city }));
    await setPreference("city", city);
    await fetchAqi({ city });
  };

  const handleOnboardingSave = async (next: UserProfile, aqi: AqiResponse | null) => {
    setShowOnboarding(false);
    setProfile((prev) => ({ ...next, city: next.city ?? prev.city }));
    if (aqi) applyAqi(aqi);
    await saveProfile(next).catch(() => {});
  };

  const handleOnboardingSkip = async () => {
    setShowOnboarding(false);
    await markOnboardingSeen().catch(() => {});
  };

  const handleChangeRoom = async (room: string) => {
    setRoomName(room);
    await setPreference("roomName", room);
  };

  const handleAddPhotos = async (fileList: FileList) => {
    if (isAnalyzing) return;
    const all = Array.from(fileList);
    const remaining = MAX_PHOTOS - photos.length;
    const files = all.slice(0, Math.max(0, remaining));
    setUploadError(
      all.length > files.length ? `You can add up to ${MAX_PHOTOS} photos per scan.` : null
    );

    const results = await Promise.allSettled(
      files.map(async (file): Promise<PendingPhoto> => {
        const { upload, thumbnail } = await compressPhoto(file);
        return {
          id: crypto.randomUUID(),
          name: file.name,
          label: file.name.replace(/\.[^/.]+$/, "").slice(0, 22) || "Room Photo",
          dataUrl: thumbnail,
          upload,
        };
      })
    );
    const added = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
    if (added.length < files.length) {
      setUploadError("Some files could not be read. Use JPEG, PNG or WebP images.");
    }
    // Slice again: another drop may have landed while these were compressing
    setPhotos((prev) => [...prev, ...added].slice(0, MAX_PHOTOS));
  };

  const handleRemovePhoto = (id: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
    setUploadError(null);
  };

  const handleAnalyze = async () => {
    if (photos.length === 0 || isAnalyzing) return;
    setIsAnalyzing(true);
    setUploadError(null);
    setMobileTab("dashboard");

    try {
      const form = new FormData();
      photos.forEach((p, i) => form.append("photos", p.upload, `photo-${i + 1}.jpg`));
      form.append("roomName", roomName);
      // Profile choices are optional; the server ignores anything not in the allowed lists
      if (profile.household) form.append("household", profile.household);
      if (profile.travel) form.append("travel", profile.travel);
      // Only send a live reading, never the placeholder default
      if (previewHighAqi) form.append("outdoorAqi", "165");
      else if (aqiData.fetchStatus === "ok") form.append("outdoorAqi", String(aqiData.aqi));

      const res = await fetch("/api/analyze", { method: "POST", body: form });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json) {
        throw new Error(json?.error ?? "Analysis failed. Please try again.");
      }
      const result = json as AnalysisResult;

      const id = crypto.randomUUID();
      const newScan: RoomScan = {
        ...result,
        id,
        createdAt: Date.now(),
        roomName,
        photos: photos.map(({ id, name, label, dataUrl }) => ({ id, name, label, dataUrl })),
        tasks: result.tasks.map((t, i) => ({ ...t, id: `${id}-${i}`, completed: false })),
      };

      await saveScan(newScan);
      setScans((prev) => [newScan, ...prev]);
      setActiveScanId(newScan.id);
      setPhotos([]);
    } catch (err) {
      // Photos stay selected so the user can retry
      setUploadError(
        err instanceof TypeError
          ? "Network error. Check your connection and try again."
          : err instanceof Error
            ? err.message
            : "Analysis failed. Please try again."
      );
    } finally {
      setIsAnalyzing(false);
    }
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
  const keepClosed = previewHighAqi || !(aqiData.canOpenWindows ?? effectiveAqi < 100);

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
        onEditProfile={() => setShowOnboarding(true)}
      />

      <main className="mx-auto max-w-7xl px-4 py-5 md:px-6 md:py-7">
        <h1 className="sr-only">SnapAeroAI air quality dashboard</h1>
        {/* Mobile AQI & Window Safety Card */}
        <section className="mb-4 rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-[0_4px_16px_-2px_rgba(15,23,42,0.04)] md:hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${
                keepClosed
                  ? "bg-[#ffdad6] text-[#93000a]"
                  : "bg-[#6cf8bb]/60 text-[#005236]"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  keepClosed ? "bg-[#ba1a1a]" : "bg-[#006c49]"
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
              keepClosed
                ? "bg-[#fff5f5] text-[#93000a]"
                : "bg-[#f0fdf4] text-[#005236]"
            }`}
          >
            {keepClosed ? (
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#ba1a1a]" />
            ) : (
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#006c49]" />
            )}
            <span>
              {previewHighAqi
                ? "Keep windows closed — High AQI preview active"
                : aqiData.ventilationAdvice
                  ?? (keepClosed ? "Keep windows closed — high outdoor PM2.5" : "Safe to open windows for natural ventilation")}
            </span>
          </div>
        </section>

        {/* Hidden whenever live AQI or the profile choices are missing */}
        <SmogActionCard
          state={liveAqi !== null && (profile.household || profile.travel) ? smogAction : { kind: "hidden" }}
        />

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
                error={uploadError}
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
                      {formatScanDate(scans[0].createdAt)} {scans[0].score}/100 · {scans.length} saved scan{scans.length > 1 ? "s" : ""}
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
                    <p className="text-xs font-medium text-[#3e4850]">City, household and travel</p>
                    <p className="mt-1 text-sm text-[#131b2e]">{aqiData.city}</p>
                    <button
                      type="button"
                      onClick={() => setShowOnboarding(true)}
                      className="mt-2 min-h-11 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-sm font-semibold text-[#006591]"
                    >
                      Edit profile
                    </button>
                    {aqiData.fetchStatus === "error" && aqiData.errorMessage && (
                      <p role="alert" className="mt-1 text-xs text-[#93000a]">{aqiData.errorMessage}</p>
                    )}
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3">
                    <span className="text-sm font-medium text-[#131b2e]">
                      Preview High AQI (165)
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewHighAqi((v) => !v)}
                      aria-label="Preview high AQI"
                      aria-pressed={previewHighAqi}
                      className={`min-h-11 min-w-16 rounded-full px-3 py-1 text-xs font-semibold ${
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
              mobileTab === "history" ? "block" : "hidden md:block"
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

      <OnboardingDialog
        open={showOnboarding}
        initial={profile}
        onSave={handleOnboardingSave}
        onSkip={handleOnboardingSkip}
      />

      <MobileBottomNav activeTab={mobileTab} onChangeTab={setMobileTab} />
    </div>
  );
}
