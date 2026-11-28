"use client";

import { AlertTriangle, CheckCircle2, Loader2, Sparkles } from "lucide-react";
import type { RoomScan } from "@/lib/types";

interface DiagnosisCardProps {
  scan: RoomScan | null;
  isAnalyzing: boolean;
}

export function DiagnosisCard({ scan, isAnalyzing }: DiagnosisCardProps) {
  if (isAnalyzing) {
    return (
      <section role="status" className="rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-[0_4px_16px_-2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <Loader2 aria-hidden="true" className="mb-3 h-10 w-10 animate-spin text-[#0ea5e9]" />
          <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold text-[#131b2e]">
            Scanning Room Telemetry...
          </h3>
          <p className="mt-1 max-w-md text-sm text-[#64748b]">
            Detecting moisture zones, dust traps, and airflow obstructions from your room photos.
          </p>
        </div>
      </section>
    );
  }

  if (!scan) {
    return (
      <section className="rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-[0_4px_16px_-2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f2f3ff] text-[#006591]">
            <Sparkles className="h-6 w-6" />
          </div>
          <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold text-[#131b2e]">
            No Room Scan Yet
          </h3>
          <p className="mt-1 max-w-md text-sm text-[#64748b]">
            Upload 1 or 2 room photos above and click{" "}
            <span className="font-medium text-[#131b2e]">Analyze Room Air Quality</span> to generate
            your Room Health Index and prioritized checklist.
          </p>
        </div>
      </section>
    );
  }

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (scan.score / 100) * circumference;

  const isGood = scan.score >= 75;
  const isModerate = scan.score >= 50 && scan.score < 75;
  const ringColor = isGood ? "#10b981" : isModerate ? "#d88a00" : "#ba1a1a";

  return (
    <section className="rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-5 shadow-[0_4px_16px_-2px_rgba(15,23,42,0.04)] md:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        {/* Circular Score Gauge */}
        <div className="relative flex h-24 w-24 shrink-0 items-center justify-center self-center sm:self-auto">
          <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
            <circle
              cx="48"
              cy="48"
              r={radius}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="8"
            />
            <circle
              cx="48"
              cy="48"
              r={radius}
              fill="none"
              stroke={ringColor}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#131b2e] tabular-nums">
              {scan.score}
            </span>
            <span className="text-[11px] font-medium text-[#64748b]">/100</span>
          </div>
        </div>

        {/* Summary */}
        <div className="flex-1">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              isGood
                ? "bg-[#6cf8bb]/50 text-[#005236]"
                : isModerate
                  ? "bg-[#ffddb8] text-[#653e00]"
                  : "bg-[#ffdad6] text-[#93000a]"
            }`}
          >
            {isGood ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5" />
            )}
            {scan.diagnosisTitle}
          </span>

          <h3 className="mt-2 font-[family-name:var(--font-display)] text-lg font-semibold text-[#131b2e]">
            AI Room Diagnosis Summary
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-[#3e4850]">
            {scan.diagnosisSummary} Completing the tasks below can boost your score to{" "}
            <span className="font-semibold text-[#006c49] tabular-nums">
              {scan.potentialScore}/100
            </span>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
