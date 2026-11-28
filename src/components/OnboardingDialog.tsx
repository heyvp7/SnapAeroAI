"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { LocateFixed, Loader2 } from "lucide-react";
import {
  HOUSEHOLD_OPTIONS,
  TRAVEL_OPTIONS,
  type Household,
  type Travel,
  type UserProfile,
} from "@/lib/types";

/** The body returned by GET /api/aqi, passed back so the page can show live AQI. */
export type AqiResponse = Record<string, unknown> & { city: string };

interface OnboardingDialogProps {
  open: boolean;
  initial: UserProfile;
  /** `aqi` is the live reading for the checked city, or null if no city was entered. */
  onSave: (profile: UserProfile, aqi: AqiResponse | null) => void;
  /** Skip for now, or Escape. */
  onSkip: () => void;
}

type Status =
  | { kind: "idle" }
  | { kind: "busy"; message: string }
  | { kind: "error"; message: string };

export function OnboardingDialog({ open, initial, onSave, onSkip }: OnboardingDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const cityErrorId = useId();

  const [city, setCity] = useState(initial.city ?? "");
  const [household, setHousehold] = useState<Household | undefined>(initial.household);
  const [travel, setTravel] = useState<Travel | undefined>(initial.travel);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const busy = status.kind === "busy";

  // Open/close the native modal. showModal() keeps focus inside the dialog.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      returnFocusRef.current = document.activeElement as HTMLElement | null;
      setCity(initial.city ?? "");
      setHousehold(initial.household);
      setTravel(initial.travel);
      setStatus({ kind: "idle" });
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
      returnFocusRef.current?.focus?.();
    }
  }, [open, initial]);

  const handleUseLocation = () => {
    if (!("geolocation" in navigator)) {
      setStatus({ kind: "error", message: "Location is not available. Please type your city." });
      return;
    }
    setStatus({ kind: "busy", message: "Finding your location…" });
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const res = await fetch(`/api/aqi?lat=${coords.latitude}&lon=${coords.longitude}`);
          const json = await res.json();
          if (!res.ok) throw new Error();
          setCity(json.city);
          setStatus({ kind: "idle" });
        } catch {
          setStatus({ kind: "error", message: "Could not find your city. Please type it." });
        }
      },
      () => setStatus({ kind: "error", message: "Location permission denied. Please type your city." }),
      { timeout: 10000 }
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const trimmed = city.trim();
    if (!trimmed) {
      onSave({ household, travel }, null);
      return;
    }
    setStatus({ kind: "busy", message: "Checking city…" });
    try {
      const res = await fetch(`/api/aqi?city=${encodeURIComponent(trimmed)}`);
      const json = await res.json().catch(() => null);
      if (res.status === 404) {
        setStatus({ kind: "error", message: `We couldn't find "${trimmed}". Check the spelling.` });
        return;
      }
      if (!res.ok || !json) {
        setStatus({ kind: "error", message: "Could not check the city right now. Try again." });
        return;
      }
      setStatus({ kind: "idle" });
      onSave({ city: json.city, household, travel }, json as AqiResponse);
    } catch {
      setStatus({ kind: "error", message: "Network error. Check your connection and try again." });
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        // Escape: close and remember, same as Skip
        e.preventDefault();
        onSkip();
      }}
      className="m-auto max-h-[100dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl bg-white p-0 text-[#131b2e] shadow-xl backdrop:bg-[#0f172a]/50"
    >
      <form onSubmit={handleSubmit} className="space-y-5 p-5" noValidate>
        <h2
          id={titleId}
          className="font-[family-name:var(--font-display)] text-lg font-semibold"
        >
          Set up SnapAeroAI
        </h2>

        <div>
          <label htmlFor="onboarding-city" className="block text-sm font-medium text-[#3e4850]">
            City
          </label>
          <div className="mt-1 flex flex-wrap gap-2">
            <input
              id="onboarding-city"
              type="text"
              autoComplete="address-level2"
              placeholder="Type your city"
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                if (status.kind === "error") setStatus({ kind: "idle" });
              }}
              aria-invalid={status.kind === "error"}
              aria-describedby={cityErrorId}
              className="min-h-11 min-w-0 flex-1 rounded-lg border border-[#cbd5e1] px-3 text-base"
            />
            <button
              type="button"
              onClick={handleUseLocation}
              disabled={busy}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#cbd5e1] px-3 text-sm font-medium text-[#006591] disabled:opacity-50"
            >
              <LocateFixed className="h-4 w-4" aria-hidden />
              Use my location
            </button>
          </div>
          {/* Announced to screen readers for both loading and errors */}
          <p
            id={cityErrorId}
            role="status"
            aria-live="polite"
            className={`mt-1 min-h-4 text-xs ${status.kind === "error" ? "text-[#93000a]" : "text-[#006591]"}`}
          >
            {status.kind === "busy" && (
              <Loader2 className="mr-1 inline h-3 w-3 animate-spin" aria-hidden />
            )}
            {status.kind !== "idle" ? status.message : ""}
          </p>
        </div>

        <RadioGroup
          legend="Who lives here?"
          name="household"
          options={HOUSEHOLD_OPTIONS}
          value={household}
          onChange={setHousehold}
        />

        <RadioGroup
          legend="How do you usually travel?"
          name="travel"
          options={TRAVEL_OPTIONS}
          value={travel}
          onChange={setTravel}
        />

        <p className="text-xs text-[#64748b]">
          Saved on this device. Your answers are sent with your photos to the AI to tailor advice.
        </p>

        <div className="flex justify-between gap-3">
          <button
            type="button"
            onClick={onSkip}
            className="min-h-11 rounded-lg px-4 text-sm font-medium text-[#3e4850]"
          >
            Skip for now
          </button>
          <button
            type="submit"
            disabled={busy}
            className="min-h-11 rounded-lg bg-[#006591] px-6 text-sm font-semibold text-white disabled:opacity-50"
          >
            Save
          </button>
        </div>
      </form>
    </dialog>
  );
}

interface RadioGroupProps<T extends string> {
  legend: string;
  name: string;
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T | undefined;
  onChange: (value: T) => void;
}

function RadioGroup<T extends string>({ legend, name, options, value, onChange }: RadioGroupProps<T>) {
  return (
    <fieldset>
      <legend className="text-sm font-medium text-[#3e4850]">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o.value}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[#cbd5e1] px-3 text-sm has-[:checked]:border-[#006591] has-[:checked]:bg-[#e6f4fb] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#006591]"
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="h-4 w-4 accent-[#006591]"
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
