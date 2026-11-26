# SnapAeroAI — UI/UX Design Process & Google Stitch Workflow

This document records the exact design workflow used to generate the high-fidelity UI states for **SnapAeroAI** using Google Stitch, for documentation and future reference.

---

## 1. Initial Prompt & Generation
We crafted a targeted design brief describing the **Urban Air Quality Assistant** dashboard (desktop-first, mobile-optimized):
- **Branding & Vibe:** Eco-telemetry / clean air aesthetic (fresh slate/sky blue, mint green, warm amber accents).
- **Core Modules Requested:**
  1. Top App Header with PWA install button.
  2. Outdoor Air Quality & Ventilation banner (AQI status, "safe to open windows" badge, city/location picker).
  3. Room Photo Upload dropzone (max 5 photos, desktop drag-and-drop + mobile picker, thumbnails with delete icons).
  4. Air Quality Score gauge (0–100) & Prioritized Task Checklist (High/Medium/Low priority badges, air-quality impact reasons, minute estimations, completion checkboxes).
  5. Date-wise history sidebar for past scans.

**Result from Stitch:**
Google Stitch initially generated a single, fully populated dashboard screen. While comprehensive, a single screen didn't capture the entire user journey (e.g. empty first-time onboarding, scanning loading states, poor AQI alerts).

---

## 2. Iterative State Generation via Stitch Features

To get production-ready coverage for all edge cases and screens, we used Google Stitch's built-in AI refinement actions:

### A. "Generate -> Missing States"
- Selected the dashboard and used **Generate → Missing States** to create the user flow from **Page 0 (Empty first-time state)** to the active dashboard.
- This yielded:
  - `snapaeroai_empty_first_time_state_1 & 2`: Clean onboarding UI guiding the user to take their first room photos.
  - `snapaeroai_scanning_analysis_state`: Multi-photo scanning & AI analysis animation state.
  - `snapaeroai_high_aqi_alert_state`: Contrasting alert state when outdoor AQI is poor (`AQI 165 - Unhealthy`), warning the user to keep windows closed.
  - `snapaeroai_macos_file_picker_state`: Native file picker dialog state.

### B. "Generate -> Instant Prototype"
- Clicked the initial screen and selected **Generate → Instant Prototype** to establish interactive transitions between the upload dropzone, loading state, and populated dashboard.

### C. Mobile Adaptation
- Repeated the process for mobile viewports to generate dedicated responsive layouts:
  - `snapaeroai_mobile_dashboard`
  - `snapaeroai_mobile_empty_first_time_state`
  - `snapaeroai_mobile_scanning_analysis_state`

---

## 3. Export & Workspace Integration
1. Downloaded the exported project ZIP from Google Stitch.
2. Unzipped into the workspace under `./stitch-design/`:
   - `fresh_air_telemetry/DESIGN.md`: Complete design token registry (colors, typography, spacing).
   - Component state folders containing `code.html` (pure Tailwind CSS) and visual reference `screen.png`.

---

## 4. Key Takeaways for Socials / Content Creation
- **Don't settle for the first generated screen:** AI design tools often give a generic happy-path. Use **Missing States** to force it to think through empty states, loading indicators, and error/alert states.
- **Prototype early:** Instant prototypes help test whether the transitions between uploading photos and seeing prioritized tasks feel natural.
- **Mobile-first exports:** Generating explicit mobile states ensures the PWA isn't just a squished desktop view, but has proper bottom sheets, touch targets, and camera triggers.
