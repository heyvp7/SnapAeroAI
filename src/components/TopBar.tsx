"use client";

import { useRef, useState } from "react";
import {
  Wind,
  Download,
  MapPin,
  LocateFixed,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
  Search,
  Loader2,
  X,
} from "lucide-react";
import type { AqiData } from "@/lib/types";

interface TopBarProps {
  aqiData: AqiData;
  previewHighAqi: boolean;
  onTogglePreviewAqi: () => void;
  /** @deprecated – use onRequestAqi instead */
  onChangeCity?: (city: string) => void;
  /** Called when the user wants us to fetch AQI from known coords/city */
  onRequestAqi: (params: { lat: number; lon: number } | { city: string }) => void;
  roomName: string;
  onChangeRoom: (room: string) => void;
  onInstallPwa?: () => void;
  canInstallPwa?: boolean;
}

const QUICK_CITIES = [
  "Chennai, India",
  "Bengaluru, India",
  "Mumbai, India",
  "New Delhi, India",
  "Hyderabad, India",
  "Kolkata, India",
];

const ROOMS = ["Living Room", "Bedroom", "Kitchen", "Home Office"];

export function TopBar({
  aqiData,
  previewHighAqi,
  onTogglePreviewAqi,
  onRequestAqi,
  roomName,
  onChangeRoom,
  onInstallPwa,
}: TopBarProps) {
  const effectiveAqi = previewHighAqi ? 165 : aqiData.aqi;
  const isHighAqi = effectiveAqi >= 150;
  const isModerate = effectiveAqi >= 51 && effectiveAqi < 150;

  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [showCitySearch, setShowCitySearch] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Use My Location ──────────────────────────────────────────────────────
  const handleUseMyLocation = () => {
    if (!("geolocation" in navigator)) {
      setGeoError("Geolocation is not supported by your browser.");
      return;
    }
    setGeoLoading(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        onRequestAqi({ lat: pos.coords.latitude, lon: pos.coords.longitude });
      },
      (err) => {
        setGeoLoading(false);
        const msg =
          err.code === 1
            ? "Location access denied. Please allow it in browser settings."
            : "Could not get your location. Try searching by city.";
        setGeoError(msg);
      },
      { timeout: 10000 }
    );
  };

  // ── City search with 500ms debounce ─────────────────────────────────────
  const handleSearchChange = (value: string) => {
    setSearchValue(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (value.trim().length < 2) return;
    debounceRef.current = setTimeout(() => {
      onRequestAqi({ city: value.trim() });
      setShowCitySearch(false);
      setSearchValue("");
    }, 500);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && searchValue.trim().length >= 2) {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      onRequestAqi({ city: searchValue.trim() });
      setShowCitySearch(false);
      setSearchValue("");
    }
    if (e.key === "Escape") {
      setShowCitySearch(false);
      setSearchValue("");
    }
  };

  // ── Derived display helpers ──────────────────────────────────────────────
  const canOpen = aqiData.canOpenWindows ?? effectiveAqi < 100;
  const windowAdvice = previewHighAqi
    ? "Keep windows closed — High AQI preview active"
    : aqiData.ventilationAdvice
      ? aqiData.ventilationAdvice
      : canOpen
        ? "Safe to open windows for natural airflow"
        : "Keep windows closed — high outdoor PM2.5";

  const categoryLabel = previewHighAqi
    ? "Unhealthy"
    : aqiData.category ?? (isHighAqi ? "Unhealthy" : isModerate ? "Moderate" : "Good");

  const fetchStatus = aqiData.fetchStatus ?? "idle";

  return (
    <header className="sticky top-0 z-30 border-b border-[#e2e8f0] bg-[#ffffff]/90 backdrop-blur-md">
      {/* ═══════════════════════════════ Desktop Header ════════════════════════════════ */}
      <div className="mx-auto hidden max-w-7xl items-center justify-between px-6 py-3 md:flex">
        {/* Logo */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#006591] text-white shadow-sm">
            <Wind className="h-5 w-5" />
          </div>
          <span className="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-[#131b2e]">
            SnapAero<span className="text-[#0ea5e9]">AI</span>
          </span>
        </div>

        {onInstallPwa && (
          <button
            type="button"
            onClick={onInstallPwa}
            className="inline-flex items-center gap-2 rounded-lg bg-[#006591] px-3.5 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-[#004c6e]"
          >
            <Download className="h-3.5 w-3.5" />
            Install PWA
          </button>
        )}
      </div>

      {/* ═══════════════════════════ Desktop Sub-bar: AQI ══════════════════════════════ */}
      <div className="hidden border-t border-[#f1f5f9] bg-[#faf8ff] md:block">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-2.5">

          {/* Left: AQI badge + ventilation advice */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* AQI pill */}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold tabular-nums ${
                isHighAqi
                  ? "bg-[#ffdad6] text-[#93000a]"
                  : isModerate
                    ? "bg-[#ffddb8] text-[#653e00]"
                    : "bg-[#6cf8bb]/50 text-[#005236]"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isHighAqi ? "bg-[#ba1a1a]" : isModerate ? "bg-[#d88a00]" : "bg-[#006c49]"
                }`}
              />
              {fetchStatus === "loading" ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <>AQI {effectiveAqi} · {categoryLabel}</>
              )}
            </span>

            {/* PM2.5 / PM10 mini pills */}
            {!previewHighAqi && aqiData.pm2_5 !== undefined && (
              <span className="rounded-full border border-[#e2e8f0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#3e4850]">
                PM2.5 {aqiData.pm2_5} · PM10 {aqiData.pm10}
              </span>
            )}

            {/* Window advice */}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                isHighAqi || (!previewHighAqi && !canOpen)
                  ? "border-[#ffdad6] bg-[#fff5f5] text-[#93000a]"
                  : "border-[#e2e8f0] bg-white text-[#3e4850]"
              }`}
            >
              {isHighAqi || (!previewHighAqi && !canOpen) ? (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#ba1a1a]" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#006c49]" />
              )}
              {windowAdvice}
            </span>

            {/* AQI preview toggle */}
            <button
              type="button"
              onClick={onTogglePreviewAqi}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                previewHighAqi
                  ? "border-[#ba1a1a]/30 bg-[#ffdad6]/50 text-[#93000a]"
                  : "border-[#e2e8f0] bg-white text-[#3e4850] hover:bg-[#f2f3ff]"
              }`}
            >
              <RefreshCw className="h-3 w-3" />
              {previewHighAqi ? "Exit AQI 165 Preview" : "Preview AQI 165"}
            </button>
          </div>

          {/* Right: location controls */}
          <div className="relative flex items-center gap-2">
            {/* City label */}
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#3e4850]">
              <MapPin className="h-3.5 w-3.5 text-[#006591]" />
              {fetchStatus === "loading" ? (
                <span className="italic text-[#64748b]">Fetching…</span>
              ) : (
                <span className="max-w-[160px] truncate">{aqiData.city}</span>
              )}
            </span>

            {/* Error badge */}
            {fetchStatus === "error" && aqiData.errorMessage && (
              <span className="rounded-full bg-[#ffdad6] px-2 py-0.5 text-[11px] font-medium text-[#93000a]">
                {aqiData.errorMessage}
              </span>
            )}

            {/* Use My Location */}
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={geoLoading}
              className="inline-flex items-center gap-1 rounded-lg border border-[#e2e8f0] bg-white px-2.5 py-1 text-xs font-medium text-[#131b2e] transition hover:bg-[#f2f3ff] disabled:opacity-60"
            >
              {geoLoading ? (
                <Loader2 className="h-3 w-3 animate-spin text-[#006591]" />
              ) : (
                <LocateFixed className="h-3 w-3 text-[#006591]" />
              )}
              Use My Location
            </button>

            {/* City search toggle */}
            <button
              type="button"
              onClick={() => setShowCitySearch((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#e2e8f0] bg-white px-2.5 py-1 text-xs font-medium text-[#131b2e] transition hover:bg-[#f2f3ff]"
            >
              <Search className="h-3 w-3 text-[#006591]" />
              Search City
            </button>

            {/* City search dropdown */}
            {showCitySearch && (
              <div className="absolute right-0 top-full z-50 mt-1 w-72 rounded-xl border border-[#e2e8f0] bg-white p-3 shadow-lg">
                <div className="flex items-center gap-1.5">
                  <Search className="h-3.5 w-3.5 shrink-0 text-[#64748b]" />
                  <input
                    autoFocus
                    type="text"
                    value={searchValue}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    onKeyDown={handleSearchKeyDown}
                    placeholder="Type a city name…"
                    className="flex-1 bg-transparent text-sm text-[#131b2e] outline-none placeholder:text-[#94a3b8]"
                  />
                  <button
                    type="button"
                    onClick={() => { setShowCitySearch(false); setSearchValue(""); }}
                    className="text-[#94a3b8] hover:text-[#131b2e]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-1 text-[10px] text-[#94a3b8]">
                  Press Enter or wait 500ms to search · Esc to close
                </p>
                <hr className="my-2 border-[#f1f5f9]" />
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#64748b]">
                  Quick select
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_CITIES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        onRequestAqi({ city: c });
                        setShowCitySearch(false);
                        setSearchValue("");
                      }}
                      className="rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-1 text-[11px] font-medium text-[#131b2e] hover:bg-[#f2f3ff] hover:text-[#006591]"
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Geo error */}
        {geoError && (
          <div className="border-t border-[#ffdad6] bg-[#fff5f5] px-6 py-2 text-xs font-medium text-[#93000a]">
            {geoError}
          </div>
        )}
      </div>

      {/* ═══════════════════════════════ Mobile Header ═════════════════════════════════ */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 md:hidden">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0ea5e9] text-white">
            <Wind className="h-4 w-4" />
          </div>
          <span className="font-[family-name:var(--font-display)] text-base font-bold text-[#131b2e]">
            SnapAero<span className="text-[#0ea5e9]">AI</span>
          </span>
        </div>

        {/* Mobile location row */}
        <div className="flex items-center gap-2">
          {/* Use My Location (icon only on mobile) */}
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={geoLoading}
            aria-label="Use my location"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-[#006591] disabled:opacity-60"
          >
            {geoLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LocateFixed className="h-4 w-4" />
            )}
          </button>

          {/* Mobile search city */}
          <button
            type="button"
            onClick={() => setShowCitySearch((v) => !v)}
            aria-label="Search city"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-[#006591]"
          >
            <Search className="h-4 w-4" />
          </button>

          {/* Room selector */}
          <div className="relative">
            <select
              aria-label="Select Room"
              value={roomName}
              onChange={(e) => onChangeRoom(e.target.value)}
              className="appearance-none rounded-full border border-[#e2e8f0] bg-[#f8fafc] py-1 pl-3 pr-6 text-xs font-medium text-[#131b2e] outline-none"
            >
              {ROOMS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Mobile city search overlay */}
      {showCitySearch && (
        <div className="border-t border-[#f1f5f9] bg-white px-4 pb-3 pt-2 md:hidden">
          <div className="flex items-center gap-2 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2">
            <Search className="h-4 w-4 shrink-0 text-[#64748b]" />
            <input
              autoFocus
              type="text"
              value={searchValue}
              onChange={(e) => handleSearchChange(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search city (e.g. Tokyo, Japan)…"
              className="flex-1 bg-transparent text-sm text-[#131b2e] outline-none placeholder:text-[#94a3b8]"
            />
            <button
              type="button"
              onClick={() => { setShowCitySearch(false); setSearchValue(""); }}
              className="text-[#94a3b8]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {QUICK_CITIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  onRequestAqi({ city: c });
                  setShowCitySearch(false);
                  setSearchValue("");
                }}
                className="rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-1 text-[11px] font-medium text-[#131b2e]"
              >
                {c}
              </button>
            ))}
          </div>
          {geoError && (
            <p className="mt-2 text-xs text-[#93000a]">{geoError}</p>
          )}
        </div>
      )}
    </header>
  );
}
