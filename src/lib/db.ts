import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { LEGACY_TRAVEL_PRIVATE, isHousehold, isTravel, type CachedDailyAction, type RoomScan, type UserProfile } from "./types";

interface SnapAeroDB extends DBSchema {
  scans: {
    key: string;
    value: RoomScan;
    indexes: { "by-createdAt": number };
  };
  preferences: {
    key: string;
    value: { key: string; value: string };
  };
}

const DB_NAME = "snapaero-ai-db";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<SnapAeroDB>> | null = null;

function getDb(): Promise<IDBPDatabase<SnapAeroDB>> | null {
  if (typeof window === "undefined") return null;
  if (!dbPromise) {
    dbPromise = openDB<SnapAeroDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("scans")) {
          const store = db.createObjectStore("scans", { keyPath: "id" });
          store.createIndex("by-createdAt", "createdAt");
        }
        if (!db.objectStoreNames.contains("preferences")) {
          db.createObjectStore("preferences", { keyPath: "key" });
        }
      },
    });
  }
  return dbPromise;
}

export async function getAllScans(): Promise<RoomScan[]> {
  const db = getDb();
  if (!db) return [];
  const database = await db;
  const all = await database.getAllFromIndex("scans", "by-createdAt");
  return all.reverse();
}

export async function saveScan(scan: RoomScan): Promise<void> {
  const db = getDb();
  if (!db) return;
  const database = await db;
  await database.put("scans", scan);
}

export async function toggleTaskInScan(
  scanId: string,
  taskId: string
): Promise<RoomScan | null> {
  const db = getDb();
  if (!db) return null;
  const database = await db;
  const scan = await database.get("scans", scanId);
  if (!scan) return null;

  const updated: RoomScan = {
    ...scan,
    tasks: scan.tasks.map((t) =>
      t.id === taskId ? { ...t, completed: !t.completed } : t
    ),
  };
  await database.put("scans", updated);
  return updated;
}

export async function deleteScan(scanId: string): Promise<void> {
  const db = getDb();
  if (!db) return;
  const database = await db;
  await database.delete("scans", scanId);
}

export async function getPreference(key: string): Promise<string | null> {
  const db = getDb();
  if (!db) return null;
  const database = await db;
  const row = await database.get("preferences", key);
  return row ? row.value : null;
}

export async function setPreference(key: string, value: string): Promise<void> {
  const db = getDb();
  if (!db) return;
  const database = await db;
  await database.put("preferences", { key, value });
}

// ─── Household profile (stored as rows in the `preferences` store) ───────────

const ONBOARDING_SEEN_KEY = "onboardingSeen";

export async function getProfile(): Promise<UserProfile & { onboardingSeen: boolean }> {
  const [city, household, travel, seen] = await Promise.all([
    getPreference("city"),
    getPreference("household"),
    getPreference("travel"),
    getPreference(ONBOARDING_SEEN_KEY),
  ]);
  return {
    city: city ?? undefined,
    household: isHousehold(household) ? household : undefined,
    travel: isTravel(travel) ? travel : undefined,
    // Old "Bike/Car" answers must be re-chosen, so show the popup once more
    onboardingSeen: seen === "true" && travel !== LEGACY_TRAVEL_PRIVATE,
  };
}

/** Saves the given fields (an empty field clears the saved value) and marks onboarding as seen. */
export async function saveProfile(profile: UserProfile): Promise<void> {
  const db = getDb();
  if (!db) return;
  const database = await db;
  const tx = database.transaction("preferences", "readwrite");
  const rows: Array<[string, string | undefined]> = [
    ["household", profile.household],
    ["travel", profile.travel],
  ];
  if (profile.city) rows.push(["city", profile.city]);
  for (const [key, value] of rows) {
    if (value) tx.store.put({ key, value });
    else tx.store.delete(key);
  }
  tx.store.put({ key: ONBOARDING_SEEN_KEY, value: "true" });
  await tx.done;
}

/** Remembers that the user skipped onboarding, so it does not reappear. */
export async function markOnboardingSeen(): Promise<void> {
  await setPreference(ONBOARDING_SEEN_KEY, "true");
  // Drop an old "Bike/Car" answer so skipping does not bring the popup back
  if ((await getPreference("travel")) === LEGACY_TRAVEL_PRIVATE) {
    const db = getDb();
    if (db) await (await db).delete("preferences", "travel");
  }
}

// ─── Today's Smog Action card cache (one row in `preferences`) ───────────────

const DAILY_ACTION_KEY = "dailyAction";

/** Returns the cached card only if it matches `cacheKey`. */
export async function getCachedDailyAction(cacheKey: string): Promise<CachedDailyAction | null> {
  const raw = await getPreference(DAILY_ACTION_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as CachedDailyAction;
    return parsed.cacheKey === cacheKey && Array.isArray(parsed.actions) ? parsed : null;
  } catch {
    return null;
  }
}

export async function saveDailyAction(card: CachedDailyAction): Promise<void> {
  await setPreference(DAILY_ACTION_KEY, JSON.stringify(card));
}
