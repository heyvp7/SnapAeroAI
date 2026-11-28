import "server-only";

import { GoogleGenAI, Type, type Schema } from "@google/genai";
import {
  HOUSEHOLD_OPTIONS,
  TRAVEL_OPTIONS,
  type AnalysisResult,
  type AnalysisTask,
  type Household,
  type RoomScan,
  type TaskPriority,
  type Travel,
} from "@/lib/types";

/**
 * Photo analysis models, tried in this order until one answers (for example when a
 * model returns 503 "high demand"). All accept image input.
 */
const GEMINI_MODELS = ["gemini-4-hydrogen", "gemini-3.8-flash", "gemini-3.6-flash"] as const;

const ANALYSIS_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    score: {
      type: Type.INTEGER,
      description:
        "Estimated indoor air quality and hygiene score from 0 (worst) to 100 (best) based on visual evidence in the photos.",
    },
    potentialScore: {
      type: Type.INTEGER,
      description:
        "Realistic score from 0 to 100 achievable after completing the recommended tasks (must be >= score).",
    },
    statusLabel: {
      type: Type.STRING,
      enum: ["Good", "Moderate", "Needs Attention", "Unhealthy"],
      description: "Overall room air quality status label.",
    },
    diagnosisTitle: {
      type: Type.STRING,
      description:
        "Short, specific 3-7 word headline summarizing the main air quality findings in the photos.",
    },
    diagnosisSummary: {
      type: Type.STRING,
      description:
        "Concise 1-2 sentence plain-English summary referencing concrete visual observations from the room photos and outdoor ventilation context.",
    },
    tasks: {
      type: Type.ARRAY,
      description:
        "Prioritized list of 3 to 7 concrete, actionable tasks to improve indoor air quality based on what is visible in the photos.",
      items: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: "Short imperative action title (max ~10 words).",
          },
          detail: {
            type: Type.STRING,
            description:
              "Brief explanation of why this matters for indoor air quality, referencing what was observed.",
          },
          duration: {
            type: Type.STRING,
            description: "Estimated time to complete, e.g. '~5m', '~15m', '~30m'.",
          },
          priority: {
            type: Type.STRING,
            enum: ["High", "Medium", "Low"],
            description: "Urgency/impact level for indoor air quality.",
          },
        },
        required: ["title", "detail", "duration", "priority"],
      },
    },
  },
  required: [
    "score",
    "potentialScore",
    "statusLabel",
    "diagnosisTitle",
    "diagnosisSummary",
    "tasks",
  ],
};

const SYSTEM_INSTRUCTION = [
  "You are SnapAeroAI, an expert indoor air quality and home hygiene specialist.",
  "Inspect the provided room photos carefully for visual factors that affect indoor air quality, respiratory comfort, and odour:",
  "- Dust accumulation on desks, shelves, fans, vents, or floors",
  "- Clutter, piled laundry, damp towels, or unmade bedding that trap dust mites and moisture",
  "- Unwashed dishes, food residue, open trash, or standing water",
  "- Blocked or closed windows, obstructed vents/AC filters, poor airflow",
  "- Visible mould, condensation, smoke/incense sources, or chemical containers",
  "Factor in the outdoor AQI when recommending window ventilation:",
  "- If outdoor AQI is provided and < 100, recommend opening windows for cross-ventilation where appropriate.",
  "- If outdoor AQI >= 100, advise keeping windows closed and focusing on indoor dust/source removal or filtration.",
  "- If outdoor AQI is unavailable, remind the user to check local outdoor AQI before opening windows.",
  "Be specific to what is actually visible in the photos. Do not invent objects that are not shown.",
  "Keep all titles, summaries, and task details concise, practical, and encouraging.",
  "If a household profile is given, fit the tasks to who lives there (for example, gentler and safer steps when children or elderly people are at home).",
  "Usual travel cannot be seen in the photos: include at most one task about travel, and only if a travel mode is given.",
  "Do not invent measurements or numbers that were not provided, and do not claim these steps reduce city-wide smog; describe only the effect on this home and the people in it.",
].join("\n");

const VALID_STATUS_LABELS: ReadonlyArray<RoomScan["statusLabel"]> = [
  "Good",
  "Moderate",
  "Needs Attention",
  "Unhealthy",
];

const VALID_PRIORITIES: ReadonlyArray<TaskPriority> = ["High", "Medium", "Low"];

function clampScore(value: unknown, fallback: number): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function normalizeStatusLabel(
  value: unknown,
  score: number
): RoomScan["statusLabel"] {
  if (
    typeof value === "string" &&
    VALID_STATUS_LABELS.includes(value as RoomScan["statusLabel"])
  ) {
    return value as RoomScan["statusLabel"];
  }
  if (score >= 80) return "Good";
  if (score >= 60) return "Moderate";
  if (score >= 40) return "Needs Attention";
  return "Unhealthy";
}

function normalizePriority(value: unknown): TaskPriority {
  if (
    typeof value === "string" &&
    VALID_PRIORITIES.includes(value as TaskPriority)
  ) {
    return value as TaskPriority;
  }
  return "Medium";
}

function normalizeResult(raw: unknown): AnalysisResult {
  const data = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;

  const score = clampScore(data.score, 65);
  const potentialScore = Math.max(score, clampScore(data.potentialScore, Math.min(98, score + 20)));
  const statusLabel = normalizeStatusLabel(data.statusLabel, score);

  const diagnosisTitle =
    typeof data.diagnosisTitle === "string" && data.diagnosisTitle.trim()
      ? data.diagnosisTitle.trim().slice(0, 120)
      : "Room Air Quality Assessment";

  const diagnosisSummary =
    typeof data.diagnosisSummary === "string" && data.diagnosisSummary.trim()
      ? data.diagnosisSummary.trim().slice(0, 500)
      : "Completed visual air quality inspection for your room.";

  const rawTasks = Array.isArray(data.tasks) ? data.tasks : [];
  const tasks: AnalysisTask[] = rawTasks
    .slice(0, 8)
    .map((item): AnalysisTask | null => {
      if (!item || typeof item !== "object") return null;
      const t = item as Record<string, unknown>;
      const title = typeof t.title === "string" ? t.title.trim().slice(0, 120) : "";
      const detail = typeof t.detail === "string" ? t.detail.trim().slice(0, 300) : "";
      const duration =
        typeof t.duration === "string" && t.duration.trim()
          ? t.duration.trim().slice(0, 20)
          : "~10m";
      if (!title || !detail) return null;
      return {
        title,
        detail,
        duration,
        priority: normalizePriority(t.priority),
      };
    })
    .filter((t): t is AnalysisTask => t !== null);

  if (tasks.length === 0) {
    throw new Error("Gemini returned no actionable tasks");
  }

  return {
    score,
    potentialScore,
    statusLabel,
    diagnosisTitle,
    diagnosisSummary,
    tasks,
  };
}

export class GeminiConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiConfigError";
  }
}

export interface AnalyzeInput {
  photos: Array<{ data: Buffer; mimeType: string }>;
  roomName: string;
  outdoorAqi: number | null;
  household?: Household;
  travel?: Travel;
}

/**
 * Builds the text part of the prompt. Household and travel are turned into our own
 * fixed labels, so no free text from the profile ever reaches the model.
 */
export function buildUserPrompt(input: Omit<AnalyzeInput, "photos"> & { photoCount: number }): string {
  const aqiContext =
    input.outdoorAqi !== null
      ? `Current Outdoor US AQI: ${input.outdoorAqi} (${input.outdoorAqi < 100 ? "acceptable for window ventilation" : "polluted — avoid opening windows"}).`
      : "Current Outdoor US AQI: unavailable.";

  const householdLabel = HOUSEHOLD_OPTIONS.find((o) => o.value === input.household)?.label;
  const travelLabel = TRAVEL_OPTIONS.find((o) => o.value === input.travel)?.label;
  const profileContext = [
    householdLabel && `Household: ${householdLabel}.`,
    travelLabel && `Usual travel: ${travelLabel}.`,
  ].filter(Boolean);

  return [
    `Analyze these ${input.photoCount} photo(s) of "${input.roomName}".`,
    aqiContext,
    ...profileContext,
    "Return a structured indoor air quality score, diagnosis, and prioritized cleanup/ventilation checklist.",
  ].join(" ");
}

export async function analyzeRoomWithGemini(input: AnalyzeInput): Promise<AnalysisResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiConfigError("GEMINI_API_KEY is not configured on the server");
  }

  const ai = new GoogleGenAI({ apiKey });

  const userPrompt = buildUserPrompt({ ...input, photoCount: input.photos.length });

  const imageParts = input.photos.map((photo) => ({
    inlineData: {
      data: photo.data.toString("base64"),
      mimeType: photo.mimeType,
    },
  }));

  let lastError: unknown;
  for (const model of GEMINI_MODELS) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: [
          {
            role: "user",
            parts: [...imageParts, { text: userPrompt }],
          },
        ],
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: "application/json",
          responseSchema: ANALYSIS_RESPONSE_SCHEMA,
          temperature: 0.3,
        },
      });

      const text = response.text;
      if (!text) throw new Error("Empty response from Gemini");
      return normalizeResult(JSON.parse(text));
    } catch (err) {
      // Busy, quota, retired model or a bad answer: move on to the next model
      lastError = err;
      console.warn(`[analyze] ${model} failed:`, err instanceof Error ? err.message.slice(0, 200) : "Unknown error");
    }
  }
  throw lastError instanceof Error ? lastError : new Error("All analysis models failed");
}
