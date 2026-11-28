# SnapAeroAI — Project Overview & Staged Build Architecture

**SnapAeroAI** is an Urban Indoor Air Quality & Hygiene Assistant Progressive Web App (PWA) optimized for Desktop and installable on Mobile. Designed for bachelor apartments and urban rooms, it analyzes up to 2 room photos alongside live outdoor air quality to identify dust traps, moisture/mold hazards, odor sources, and poor ventilation, generating a prioritized, actionable cleanup checklist.

---

## Complete Project Stages

| Stage | Feature / Scope | Core Tech | Status |
|---|---|---|---|
| **Stage 1** | Project Initialization & PWA Shell | Next.js 16, TypeScript, Tailwind CSS, Web App Manifest (`app/manifest.ts`), Service Worker (`public/sw.js`) | ✅ Completed |
| **Stage 2** | Core UI & Date-wise Storage | Google Stitch design tokens, `DiagnosisCard`, `PriorityChecklist`, `HistoryTimeline`, IndexedDB (`idb`) | ✅ Completed |
| **Stage 3** | Live Outdoor Air Quality API | Open-Meteo Air Quality & Geocoding API (`/api/aqi`), GPS geolocation, dynamic ventilation advice | ✅ Completed |
| **Stage 4** | 2-Photo Upload & Mock Analysis | Client canvas compression (1024px/480px), multipart upload (`/api/analyze`), mock bachelor chore engine | ✅ Completed |
| **Stage 5** | Live Multimodal Vision AI | `@google/genai` with **`gemini-3.8-flash`**, strict JSON schema response, multimodal multi-image analysis | ✅ Completed |

---

## Architectural Flow

```
[User Camera / Dropzone (Up to 2 Photos)]
                 │
                 ▼
[Client-side Canvas Compression (imageUtils.ts)]
   ├── 1024px JPEG (Optimized for API)
   └── 480px Thumbnail (Saved to IndexedDB)
                 │
                 ▼
[POST /api/analyze] ── (Includes Outdoor AQI from /api/aqi)
                 │
                 ▼
[Google Gemini 3.8 Flash Vision (@google/genai)]
                 │
                 ▼ (Strict JSON Schema)
[Structured Air Quality Diagnosis & Prioritized Tasks]
                 │
                 ▼
[Browser IndexedDB (snapaero-ai-db)]
   └── Persisted Date-wise with Task Completion State
```

---

## Instagram Shorts & Documentation Index

All stage-by-stage learning scripts and technical summaries are saved under `/Users/aarthi.vp7/viswa/code-projects/instagram/SnapAeroAI/`:
1. `stage-0-planning-and-idea.md`: Project concept, tech stack decisions & staged roadmap.
2. `stage-1-project-setup-and-pwa.md`: Next.js 16 + PWA manifest & service worker setup.
3. `stitch-design-process.md`: Google Stitch UI workflow, "Generate Missing States" & prototyping.
4. `stage-2-core-ui-and-indexeddb.md`: Implementing the Stitch design & date-wise IndexedDB persistence.
5. `stage-3-outdoor-air-quality-api.md`: Live outdoor AQI & smart ventilation advice via Open-Meteo.
6. `stage-4-photo-upload-and-mock-analysis.md`: In-browser canvas compression & prioritized chore generation.
7. `stage-5-gemini-vision-api.md`: Real multimodal room diagnosis with `gemini-3.8-flash`.
