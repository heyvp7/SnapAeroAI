import { Leaf, Loader2 } from "lucide-react";
import type { DailyAction } from "@/lib/types";

export type SmogActionState =
  | { kind: "hidden" }
  | { kind: "loading" }
  | { kind: "unavailable" }
  | { kind: "ready"; actions: DailyAction[] };

/** Today's Smog Action card. Renders nothing when there is nothing to show. */
export function SmogActionCard({ state }: { state: SmogActionState }) {
  if (state.kind === "hidden") return null;

  return (
    <section
      aria-labelledby="smog-action-title"
      aria-busy={state.kind === "loading"}
      className="mb-6 rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-[0_4px_16px_-2px_rgba(15,23,42,0.04)] md:p-5"
    >
      <h2
        id="smog-action-title"
        className="flex items-center gap-2 font-[family-name:var(--font-display)] text-base font-semibold text-[#131b2e]"
      >
        <Leaf className="h-4 w-4 text-[#006c49]" aria-hidden />
        Today&apos;s Smog Action
      </h2>

      <div aria-live="polite">
        {state.kind === "unavailable" ? (
          <p className="mt-2 text-xs text-[#64748b]">
            Today&apos;s tips are busy right now. Please check back later.
          </p>
        ) : state.kind === "loading" ? (
          <p className="mt-2 flex items-center gap-2 text-xs text-[#64748b]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
            Preparing today&apos;s tips…
          </p>
        ) : (
          <ol className="mt-3 space-y-3">
            {state.actions.map((a, i) => (
              <li key={i} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#e6f4fb] text-xs font-semibold text-[#006591]">
                  {i + 1}
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#131b2e]">{a.title}</p>
                  <p className="text-xs text-[#3e4850]">{a.action}</p>
                  <p className="mt-0.5 text-xs text-[#006c49]">
                    <span className="font-semibold">Why: </span>
                    {a.reason}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
