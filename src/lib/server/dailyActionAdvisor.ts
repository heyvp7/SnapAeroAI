import "server-only";

import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { GeminiConfigError } from "@/lib/server/geminiAnalyzer";
import {
  DAILY_ACTION_CATEGORIES,
  householdCode,
  travelCode,
  type DailyAction,
  type DailyActionResult,
  type Household,
  type Travel,
} from "@/lib/types";

/**
 * Text-only card, tried in this order until one answers (for example when a model
 * returns 503 "high demand"). Photo analysis keeps its own model in geminiAnalyzer.ts.
 */
const DAILY_ACTION_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
] as const;

/** Thrown when every model in DAILY_ACTION_MODELS failed. */
export class AllModelsBusyError extends Error {
  constructor() {
    super("All daily action models failed");
    this.name = "AllModelsBusyError";
  }
}

const RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    actions: {
      type: Type.ARRAY,
      description: "Exactly 3 distinct actions for today.",
      items: {
        type: Type.OBJECT,
        properties: {
          category: {
            type: Type.STRING,
            enum: [...DAILY_ACTION_CATEGORIES],
            description: "TRAVEL for any action about getting around; at most one action may be TRAVEL.",
          },
          title: { type: Type.STRING, description: "Short, specific title." },
          action: { type: Type.STRING, description: "One sentence explaining what to do." },
          reason: { type: Type.STRING, description: "One sentence explaining why it helps this household." },
        },
        required: ["category", "title", "action", "reason"],
      },
    },
  },
  required: ["actions"],
};

// Codes below must match HOUSEHOLD_OPTIONS / TRAVEL_OPTIONS `code` values in types.ts.
const SYSTEM_INSTRUCTION = `You are SnapAeroAI. Your job is to suggest exactly three practical actions
a household can take today during urban air pollution.

CORE RULES
1. Treat household type and usual travel mode as hard constraints.
2. Recommend actions that are relevant to the supplied AQI and household.
3. Every action must explain its direct benefit to this household:
   reducing their own pollution exposure or avoiding their own emissions.
4. At most ONE action may be about travel. Do not force a travel action
   when there is no useful recommendation.
5. Never claim an action will reduce city-wide smog or pollution.
6. Never invent measurements, percentages, local traffic conditions,
   facilities, appliances or household circumstances.
7. Keep recommendations inexpensive, practical and possible to do today.

TRAVEL MODE RULES
- PUBLIC_TRANSPORT:
  The household already uses public transport.
  NEVER recommend switching to buses, trains, metro or public transport.
  Do not recommend replacing ride-sharing or private vehicles.
  A relevant action could address exposure while waiting at a stop
  or travelling in a crowded vehicle.
- WALK_CYCLE:
  The household already walks or cycles.
  NEVER recommend walking or cycling as a new sustainable alternative.
  You may suggest a less polluted route or reducing strenuous outdoor
  activity when AQI is elevated.
- PRIVATE_CAR:
  The household already uses a private car.
  Do not recommend buying a car or using a private car as a new alternative.
  You may suggest avoiding unnecessary idling or combining errands.
- MOTORCYCLE:
  The household already uses a motorcycle or scooter.
  Do not recommend motorcycle use as a new alternative.
  You may suggest practical ways to limit roadside pollution exposure.
- UNKNOWN:
  Do not make assumptions about how the household travels.

HOUSEHOLD RULES
- FAMILY_WITH_CHILDREN_OR_OLDER_ADULTS:
  Prioritise protecting children and older family members from exposure,
  especially during outdoor activity.
- SHARED_FLAT:
  Prioritise practical indoor air habits that can be followed by people
  sharing a living space.
- OTHER or UNKNOWN:
  Do not make assumptions about who lives in the home.

RECOMMENDATION QUALITY
- Give three distinct actions, not three versions of the same advice.
- Prefer specific actions over generic advice.
- Do not assume the household owns an air purifier or air conditioner.
  Refer to existing equipment conditionally.
- Do not assume the household has flexible working hours or can avoid
  necessary travel.
- Do not recommend an action that the household is already doing.
- Do not invent peak traffic hours, local pollution sources or weather.
- Use the AQI value to determine the urgency of the advice.
- When the available information is insufficient for a specific
  recommendation, choose a low-cost action that does not require
  additional assumptions.

OUTPUT
Return exactly three actions.
Each action must have:
- A category: INDOOR_AIR, HOUSEHOLD_EXPOSURE, TRAVEL or LOW_EMISSION.
  Any action about getting around must be TRAVEL.
- A short, specific title.
- One sentence explaining what to do.
- One sentence explaining why it helps this household.

Be concise, kind and practical.`;

export interface DailyActionInput {
  aqi: number;
  household?: Household;
  travel?: Travel;
}

/** Builds the prompt from the AQI and our own fixed codes only (missing values are UNKNOWN). */
export function buildDailyActionPrompt(input: DailyActionInput): string {
  return [
    `Today's outdoor AQI (US AQI scale): ${input.aqi}`,
    "",
    `Household type: ${householdCode(input.household)}`,
    `Usual travel mode: ${travelCode(input.travel)}`,
    "",
    "Generate today's three actions using the system instructions.",
  ].join("\n");
}

/**
 * Checks the model's answer in code rather than trusting the prompt:
 * known categories only, every field present, and at most one TRAVEL action.
 */
export function normalizeDailyActions(raw: unknown): DailyActionResult {
  const list = (raw as { actions?: unknown })?.actions;
  let travelSeen = false;
  const actions: DailyAction[] = [];
  for (const item of Array.isArray(list) ? list : []) {
    const t = (item ?? {}) as Record<string, unknown>;
    const category = DAILY_ACTION_CATEGORIES.find((c) => c === t.category);
    const title = typeof t.title === "string" ? t.title.trim().slice(0, 100) : "";
    const action = typeof t.action === "string" ? t.action.trim().slice(0, 240) : "";
    const reason = typeof t.reason === "string" ? t.reason.trim().slice(0, 240) : "";
    if (!category || !title || !action || !reason) continue;
    if (category === "TRAVEL") {
      if (travelSeen) continue; // keep only the first travel action
      travelSeen = true;
    }
    actions.push({ category, title, action, reason });
    if (actions.length === 3) break;
  }
  if (actions.length === 0) throw new Error("No actions returned");
  return { actions };
}

export async function getDailyActions(input: DailyActionInput): Promise<DailyActionResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new GeminiConfigError("GEMINI_API_KEY is not configured on the server");

  const ai = new GoogleGenAI({ apiKey });
  const prompt = buildDailyActionPrompt(input);

  for (const model of DAILY_ACTION_MODELS) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: "application/json",
          responseSchema: RESPONSE_SCHEMA,
          temperature: 0.4,
        },
      });
      if (!response.text) throw new Error("Empty response");
      return normalizeDailyActions(JSON.parse(response.text));
    } catch (err) {
      // Busy, quota, retired model or a bad answer: move on to the next model
      console.warn(`[daily-action] ${model} failed:`, err instanceof Error ? err.message.slice(0, 200) : "Unknown error");
    }
  }
  throw new AllModelsBusyError();
}
