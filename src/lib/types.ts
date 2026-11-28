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
