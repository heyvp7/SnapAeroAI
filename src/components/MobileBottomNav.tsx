"use client";

import { LayoutGrid, ScanLine, History, Settings } from "lucide-react";

export type MobileTab = "dashboard" | "scan" | "history" | "settings";

interface MobileBottomNavProps {
  activeTab: MobileTab;
  onChangeTab: (tab: MobileTab) => void;
}

const ITEMS: Array<{ id: MobileTab; label: string; icon: typeof LayoutGrid }> = [
  { id: "dashboard", label: "Dashboard", icon: LayoutGrid },
  { id: "scan", label: "Scan/Upload", icon: ScanLine },
  { id: "history", label: "History", icon: History },
  { id: "settings", label: "Settings", icon: Settings },
];

export function MobileBottomNav({ activeTab, onChangeTab }: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e2e8f0] bg-white/95 backdrop-blur-md md:hidden"
    >
      <div className="grid grid-cols-4 py-1.5">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTab(item.id)}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-12 py-1 text-xs font-medium transition ${
                active ? "text-[#006591]" : "text-[#526077]"
              }`}
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full ${
                  active ? "bg-[#0ea5e9]/15 text-[#006591]" : ""
                }`}
              >
                <Icon aria-hidden="true" className="h-4 w-4" />
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
