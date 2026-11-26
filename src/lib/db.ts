import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { RoomScan } from "./types";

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
