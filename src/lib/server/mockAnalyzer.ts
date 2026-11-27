// Server-only: importing this from a client component fails the build.
// Stage 5 puts the Gemini prompt and client in this folder too.
import "server-only";
import type { AnalysisResult, AnalysisTask } from "@/lib/types";

export function mockAnalyze(input: {
  photoCount: number;
  roomName: string;
  outdoorAqi: number | null;
}): AnalysisResult {
  const { photoCount, roomName, outdoorAqi } = input;
  const canVentilate = outdoorAqi !== null && outdoorAqi < 100;

  const tasks: AnalysisTask[] = [
    {
      title: "Wash unwashed dishes & wipe the sink",
      detail: "Food residue and standing water grow bacteria and release odours",
      duration: "~15m",
      priority: "High",
    },
    canVentilate
      ? {
          title: "Unblock the window and ventilate for 15 mins",
          detail: "Outdoor air is acceptable, so flush out stale indoor air",
          duration: "~15m",
          priority: "High",
        }
      : {
          title: "Keep windows closed and clear the vent",
          detail:
            outdoorAqi === null
              ? "Outdoor AQI is unavailable, so check it before ventilating"
              : "Outdoor air is polluted right now",
          duration: "~5m",
          priority: "High",
        },
    {
      title: "Wash or fold the piled clothes",
      detail: "Clothing piles trap moisture, dust mites and sweat odour",
      duration: "~20m",
      priority: "Medium",
    },
    {
      title: "Wipe the dusty desk with a damp cloth",
      detail: "Dry dusting throws fine particles back into the air",
      duration: "~10m",
      priority: "Medium",
    },
    {
      title: "Clean fan blades",
      detail: "Stops settled dust from being recirculated",
      duration: "~5m",
      priority: "Low",
    },
  ];

  const score = Math.min(92, 52 + photoCount * 6);

  return {
    score,
    potentialScore: Math.min(98, score + 24),
    statusLabel: score >= 75 ? "Good" : "Needs Attention",
    diagnosisTitle: score >= 75 ? "Mostly Fresh, Minor Fixes" : "Needs Attention: Dust & Odour Traps",
    diagnosisSummary: `Sample analysis (not real AI yet) of ${photoCount} photo${photoCount > 1 ? "s" : ""} in ${roomName}.`,
    tasks,
  };
}
