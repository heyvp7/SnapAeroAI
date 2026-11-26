# SnapAeroAI — Staged Implementation Plan

## Goal Description
Build **SnapAeroAI**, an Urban Air Quality Assistant Progressive Web App (PWA) optimized for Desktop and responsive/installable on Mobile. We will build and verify the project incrementally across **5 stages**:

1. **Stage 1 — Project Initialization & PWA Shell**
2. **Stage 2 — Core UI & Date-wise IndexedDB Storage**
3. **Stage 3 — Open-Meteo Outdoor Air Quality Integration**
4. **Stage 4 — Mock Photo Upload & Task Generation Flow**
5. **Stage 5 — Google Gemini Vision API Integration**

---

## User Review Required

> [!NOTE]
> **Staged Delivery:** We will complete and verify each stage before moving to the next. Stage 4 lets you test the full 5-photo upload, prioritized task list, and date-wise history without needing a `GEMINI_API_KEY` yet. In Stage 5, we will wire up the live Google Gemini API.

---

## Stage-by-Stage Breakdown

### Stage 1: Project Initialization & PWA Shell
Initialize the Next.js (App Router, TypeScript, Tailwind CSS) project and minimal PWA installability.

- `package.json`: Install `next`, `react`, `react-dom`, `lucide-react`, `idb`, and `@google/genai` (ready for later stages), plus TypeScript & Tailwind CSS devDependencies.
- `src/app/manifest.ts`, `public/sw.js`, `public/icons/icon-192.png`, `public/icons/icon-512.png`: Configure standalone PWA manifest, home-screen icons, and minimal service worker registration (`src/components/PwaRegister.tsx`).
- `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`: Clean starter shell verifying Next.js + Tailwind + PWA manifest work.

---

### Stage 2: Core UI & Date-wise IndexedDB Storage
Build the Desktop-first, Mobile-responsive UI components and local date-wise persistence.

- `src/types/scan.ts`: Shared types: `PriorityLevel`, `RoomTask`, `OutdoorAqiData`, `DailyScanRecord`.
- `src/lib/db.ts`: IndexedDB (`snapaero-db`) wrapper using `idb` to save/load scans by `dateKey` (`YYYY-MM-DD`) and toggle task completion.
- UI Components:
  - `src/components/OutdoorAqiBanner.tsx` (placeholder state in Stage 2, wired in Stage 3)
  - `src/components/PhotoUploader.tsx` (drag-and-drop + mobile picker, max 5 photos)
  - `src/components/PriorityTaskList.tsx` (Air Quality Score, priority badges, interactive checklist)
  - `src/components/HistoryTimeline.tsx` (date-wise scan list on desktop sidebar / mobile drawer)

---

### Stage 3: Open-Meteo Outdoor Air Quality Integration
Connect live outdoor AQI data without requiring any API key.

- `src/app/api/aqi/route.ts`: Accepts `?lat=...&lon=...` or `?city=...` (via Open-Meteo Geocoding) and queries `https://air-quality-api.open-meteo.com/v1/air-quality` for `us_aqi`, `pm2_5`, `pm10`. Computes `canOpenWindows` and plain-English ventilation advice.
- `src/components/OutdoorAqiBanner.tsx`: Wire "Use My Location" and city search to `/api/aqi`.

---

### Stage 4: Mock Photo Upload & Task Generation Flow
Test the complete end-to-end user flow using client-side image compression and a mock analyzer.

- `src/lib/imageUtils.ts`: Resize/compress uploaded photos via HTML Canvas (max 1024px for analysis, 480px thumbnails for IndexedDB).
- `src/app/api/analyze/route.ts`: Validate 1–5 uploaded photos and return realistic mock bachelor-room tasks (e.g., piled clothes, unwashed dishes, blocked window/vent, dusty desk) with `high` / `medium` / `low` priority. Save results date-wise into IndexedDB and verify task toggling + reload persistence.

---

### Stage 5: Google Gemini Vision API Integration
Replace the mock analyzer with live multimodal AI.

- `.env.example`: Document `GEMINI_API_KEY`.
- `src/app/api/analyze/route.ts`: Use `@google/genai` (`gemini-2.5-flash`) with `responseMimeType: "application/json"` and strict `responseSchema` to inspect all uploaded room photos (plus outdoor AQI context) and return prioritized air-quality tasks.

---

## Verification Plan (Per Stage)
- **Stage 1:** `npm run lint`, `npm run build`, and verify `/` + `/manifest.webmanifest` + `/sw.js` load cleanly.
- **Stage 2:** Verify responsive Desktop/Mobile layout and IndexedDB read/write.
- **Stage 3:** Test `/api/aqi` with coordinates & city names and verify UI banner updates.
- **Stage 4:** Upload 1–5 photos (confirm 6th is blocked), generate mock tasks, check off items, reload page, and confirm date-wise history persists.
- **Stage 5:** Set `GEMINI_API_KEY` in `.env.local`, upload real room photos, and verify structured Gemini task output.
