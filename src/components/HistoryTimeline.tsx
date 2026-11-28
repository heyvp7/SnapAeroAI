"use client";

import { Calendar, Trash2 } from "lucide-react";
import { formatScanDate, formatScanTime } from "@/lib/dateUtils";
import type { RoomScan } from "@/lib/types";

interface HistoryTimelineProps {
  scans: RoomScan[];
  activeScanId: string | null;
  onSelectScan: (scanId: string) => void;
  onDeleteScan: (scanId: string) => void;
}

export function HistoryTimeline({
  scans,
  activeScanId,
  onSelectScan,
  onDeleteScan,
}: HistoryTimelineProps) {
  return (
    <aside className="rounded-2xl border border-[#e2e8f0] bg-white p-5 shadow-[0_4px_16px_-2px_rgba(15,23,42,0.04)] md:p-6">
      <div className="mb-4">
        <p className="text-[11px] font-semibold tracking-wider text-[#006591] uppercase">
          02 / Timeline
        </p>
        <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold text-[#131b2e]">
          Date-wise History
        </h2>
      </div>

      {scans.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#e2e8f0] bg-[#faf8ff] p-4 text-center">
          <Calendar className="mx-auto mb-2 h-6 w-6 text-[#6e7881]" />
          <p className="text-xs text-[#64748b]">
            Your saved room scans will appear here in IndexedDB.
          </p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {scans.map((scan) => {
            const isActive = scan.id === activeScanId;
            const doneCount = scan.tasks.filter((t) => t.completed).length;
            const statusColor =
              scan.score >= 75
                ? "text-[#006c49]"
                : scan.score >= 50
                  ? "text-[#855300]"
                  : "text-[#ba1a1a]";

            return (
              <li
                key={scan.id}
                className={`relative rounded-xl border transition ${
                  isActive
                    ? "border-[#0ea5e9]/40 bg-[#e2e7ff]/60"
                    : "border-[#f1f5f9] bg-[#f8fafc] hover:border-[#e2e8f0] hover:bg-[#f2f3ff]/60"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectScan(scan.id)}
                  aria-current={isActive ? "true" : undefined}
                  className="flex w-full items-center justify-between gap-3 py-3 pl-4 pr-14 text-left"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#131b2e]">
                      {formatScanDate(scan.createdAt)}
                      <span className="ml-1.5 text-xs font-normal text-[#64748b]">
                        {formatScanTime(scan.createdAt)}
                      </span>
                    </p>
                    <p className="text-xs text-[#64748b] tabular-nums">
                      {doneCount}/{scan.tasks.length} tasks done · {scan.roomName}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="font-[family-name:var(--font-display)] text-base font-bold text-[#131b2e] tabular-nums">
                      {scan.score}
                      <span className="text-xs font-normal text-[#64748b]">/100</span>
                    </p>
                    <p className={`text-[11px] font-semibold ${statusColor}`}>
                      {scan.statusLabel}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  aria-label={`Delete ${scan.roomName} scan from ${formatScanDate(scan.createdAt)} ${formatScanTime(scan.createdAt)}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    // Always visible on touch screens, so guard against stray taps
                    if (window.confirm("Delete this scan? This cannot be undone.")) {
                      onDeleteScan(scan.id);
                    }
                  }}
                  className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-[#64748b] shadow-sm hover:text-[#ba1a1a]"
                >
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
