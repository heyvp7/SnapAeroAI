"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import type { ChecklistTask, TaskPriority } from "@/lib/types";

interface PriorityChecklistProps {
  tasks: ChecklistTask[];
  onToggleTask: (taskId: string) => void;
}

const FILTERS: Array<"All" | TaskPriority> = ["All", "High", "Medium", "Low"];

export function PriorityChecklist({ tasks, onToggleTask }: PriorityChecklistProps) {
  const [filter, setFilter] = useState<"All" | TaskPriority>("All");

  if (tasks.length === 0) return null;

  const completedCount = tasks.filter((t) => t.completed).length;
  const progressPct = Math.round((completedCount / tasks.length) * 100);

  const visibleTasks =
    filter === "All" ? tasks : tasks.filter((t) => t.priority === filter);

  return (
    <section className="rounded-2xl border border-[#e2e8f0] bg-white p-5 shadow-[0_4px_16px_-2px_rgba(15,23,42,0.04)] md:p-6">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-[family-name:var(--font-display)] text-base font-semibold text-[#131b2e] md:text-lg">
          Actionable Priority Checklist
        </h3>
        <span className="text-xs font-medium text-[#006591] tabular-nums">
          {completedCount}/{tasks.length} tasks completed
        </span>
      </div>

      {/* Progress Bar */}
      <div
        role="progressbar"
        aria-label="Checklist progress"
        aria-valuenow={progressPct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#f1f5f9]">
        <div
          className="h-full rounded-full bg-[#006c49] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Filter Pills */}
      <div className="mt-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const active = filter === f;
          return (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              aria-pressed={active}
              className={`min-h-11 min-w-11 rounded-full px-3.5 py-1 text-xs font-medium transition ${
                active
                  ? "bg-[#006591] text-white shadow-sm"
                  : "bg-[#f2f3ff] text-[#3e4850] hover:bg-[#e2e7ff]"
              }`}
            >
              {f}
            </button>
          );
        })}
      </div>

      {/* Task List */}
      <ul className="mt-4 space-y-2.5">
        {visibleTasks.map((task) => {
          const badgeClass =
            task.priority === "High"
              ? "bg-[#ffdad6] text-[#93000a]"
              : task.priority === "Medium"
                ? "bg-[#ffddb8] text-[#653e00]"
                : "bg-[#6cf8bb]/50 text-[#005236]";

          return (
            <li key={task.id}>
              <button
                type="button"
                onClick={() => onToggleTask(task.id)}
                role="checkbox"
                aria-checked={task.completed}
                className="flex w-full items-start justify-between gap-3 rounded-xl border border-[#f1f5f9] bg-[#f8fafc] px-4 py-3 text-left transition hover:border-[#e2e8f0] hover:bg-[#f2f3ff]/60"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                      task.completed
                        ? "border-[#006591] bg-[#006591] text-white"
                        : "border-[#cbd5e1] bg-white"
                    }`}
                  >
                    {task.completed && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                  </span>
                  <div>
                    <p
                      className={`text-sm font-medium ${
                        task.completed
                          ? "text-[#64748b] line-through"
                          : "text-[#131b2e]"
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748b]">
                      {task.detail} · {task.duration}
                    </p>
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass}`}
                >
                  {task.priority} Priority
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
