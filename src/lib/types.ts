/** Shared by the uploader UI and the /api/analyze validation. */
export const MAX_PHOTOS = 2;

export type TaskPriority = "High" | "Medium" | "Low";

export interface ChecklistTask {
  id: string;
  title: string;
  detail: string;
  duration: string;
  priority: TaskPriority;
  completed: boolean;
}

export interface RoomPhoto {
  id: string;
  name: string;
  label: string;
  dataUrl: string;
  riskTag?: string;
  riskNote?: string;
}

export interface RoomScan {
  id: string;
  createdAt: number;
  roomName: string;
  score: number;
  potentialScore: number;
  statusLabel: "Good" | "Moderate" | "Needs Attention" | "Unhealthy";
  diagnosisTitle: string;
  diagnosisSummary: string;
  photos: RoomPhoto[];
  tasks: ChecklistTask[];
}

/** A photo awaiting analysis. `upload` is sent to the server and never persisted. */
export interface PendingPhoto extends RoomPhoto {
  upload: Blob;
}

export type AnalysisTask = Pick<ChecklistTask, "title" | "detail" | "duration" | "priority">;

/** Response body of POST /api/analyze */
export interface AnalysisResult
  extends Pick<
    RoomScan,
    "score" | "potentialScore" | "statusLabel" | "diagnosisTitle" | "diagnosisSummary"
  > {
  tasks: AnalysisTask[];
}

export interface AqiData {
  aqi: number;
  city: string;
  tempC: number;
  humidity: number;
  // Stage 3 additions — optional so Stage 2 defaults still compile
  pm2_5?: number;
  pm10?: number;
  canOpenWindows?: boolean;
  category?: string;
  ventilationAdvice?: string;
  lat?: number;
  lon?: number;
  /** "idle" | "loading" | "ok" | "error" */
  fetchStatus?: "idle" | "loading" | "ok" | "error";
  errorMessage?: string;
}

/** Household choices, shared by the onboarding popup and /api/analyze. */
// `value` is what is stored and sent; `code` is what the AI prompt sees.
export const HOUSEHOLD_OPTIONS = [
  { value: "family", label: "Family with kids/elderly", code: "FAMILY_WITH_CHILDREN_OR_OLDER_ADULTS" },
  { value: "shared", label: "Shared flat / bachelors", code: "SHARED_FLAT" },
  { value: "other", label: "Other", code: "OTHER" },
] as const;

/** Usual travel choices, shared by the onboarding popup and /api/analyze. */
export const TRAVEL_OPTIONS = [
  { value: "motorcycle", label: "Motorbike/Scooter", code: "MOTORCYCLE" },
  { value: "car", label: "Car", code: "PRIVATE_CAR" },
  { value: "public", label: "Public transport", code: "PUBLIC_TRANSPORT" },
  { value: "active", label: "Walk/Cycle", code: "WALK_CYCLE" },
] as const;

/** Stored by an earlier version as "Bike/Car"; now split into motorcycle and car. */
export const LEGACY_TRAVEL_PRIVATE = "private";

export type Household = (typeof HOUSEHOLD_OPTIONS)[number]["value"];
export type Travel = (typeof TRAVEL_OPTIONS)[number]["value"];

export function isHousehold(value: unknown): value is Household {
  return HOUSEHOLD_OPTIONS.some((o) => o.value === value);
}

export function isTravel(value: unknown): value is Travel {
  return TRAVEL_OPTIONS.some((o) => o.value === value);
}

/** Prompt code for a household, or UNKNOWN when not given. */
export function householdCode(value: Household | undefined): string {
  return HOUSEHOLD_OPTIONS.find((o) => o.value === value)?.code ?? "UNKNOWN";
}

/** Prompt code for a travel mode, or UNKNOWN when not given. */
export function travelCode(value: Travel | undefined): string {
  return TRAVEL_OPTIONS.find((o) => o.value === value)?.code ?? "UNKNOWN";
}

/** Household profile saved on the device. Every field is optional. */
export interface UserProfile {
  city?: string;
  household?: Household;
  travel?: Travel;
}

/** US AQI band, used to decide when today's Smog Action card is out of date. */
export function aqiBand(aqi: number): string {
  if (aqi <= 50) return "good";
  if (aqi <= 100) return "moderate";
  if (aqi <= 150) return "sensitive";
  if (aqi <= 200) return "unhealthy";
  if (aqi <= 300) return "very-unhealthy";
  return "hazardous";
}

export const DAILY_ACTION_CATEGORIES = [
  "INDOOR_AIR",
  "HOUSEHOLD_EXPOSURE",
  "TRAVEL",
  "LOW_EMISSION",
] as const;

export type DailyActionCategory = (typeof DAILY_ACTION_CATEGORIES)[number];

export interface DailyAction {
  category: DailyActionCategory;
  title: string;
  /** What to do */
  action: string;
  /** Why it helps this household */
  reason: string;
}

/** Response body of POST /api/daily-action */
export interface DailyActionResult {
  actions: DailyAction[];
}

/** Today's Smog Action card as cached on the device. */
export interface CachedDailyAction extends DailyActionResult {
  /** local date + household + travel + AQI band */
  cacheKey: string;
}

export function dailyActionCacheKey(date: Date, aqi: number, profile: UserProfile): string {
  const day = date.toLocaleDateString("en-CA"); // YYYY-MM-DD in local time
  // Bump the version when the card format changes, so old cached cards are ignored
  return ["v3", day, profile.household ?? "-", profile.travel ?? "-", aqiBand(aqi)].join("|");
}
