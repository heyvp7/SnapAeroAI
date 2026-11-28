# SnapAeroAI

A GenAI assistant that helps families get through winter smog and urban air pollution. Snap up to two photos of a room and get an indoor air quality score with a prioritised cleanup checklist. Each day you also get three small actions tailored to your city's live AQI, who lives at home and how you usually travel.

Built for the challenge:

> Create a GenAI-powered assistant that helps families and communities navigate severe winter smog and urban air pollution. The application should suggest low-emission daily routines, indoor air quality hacks, and sustainable alternatives tailored to their location and lifestyle, while clearly explaining the direct impact of their choices.

## Preview

**Today's Smog Action**: three actions for the day, each with what to do and why it helps your household.

![Today's Smog Action card with live AQI for Chennai and three actions for a family that travels by motorbike](docs/smog-action.png)

**Room analysis**: a score out of 100, a diagnosis of what the photos show, and a checklist sorted by priority.

![AI room diagnosis with a score of 66/100 and a six-item priority checklist](docs/suggestion.png)

## Features

- **One-time setup popup.** Asks for your city, who lives at home and how you usually travel. Every field is optional, and you can change it later with **Edit profile**.
- **Live outdoor AQI.** Shows AQI, PM2.5 and PM10 for your city or current location, with window ventilation advice.
- **Today's Smog Action.** Three low-cost actions for the day, such as indoor air habits, protecting family members and at most one travel tip. Each action explains its direct benefit to you. The card is prepared in the background and cached for the day, so it doesn't slow down the app or repeat AI calls.
- **Room photo analysis.** Upload up to 2 photos. The AI looks for dust, damp, clutter, blocked ventilation and chemical sources, then returns a score, a diagnosis and a checklist that fits your household.
- **History on your device.** Scans and tasks are saved in your browser's IndexedDB. There's no account and no server database.
- **Installable PWA** that works on phone and desktop.

## How it works

![How SnapAeroAI works: the browser calls three API routes, which use Open-Meteo, OpenStreetMap and Google Gemini; results are saved in IndexedDB on the device](docs/how-it-works.svg)

The AI calls try several models in order and fall back to the next one when a model is busy, out of quota or unavailable:

| Feature | Models, in order |
|---|---|
| Room photo analysis | `gemini-4-hydrogen` → `gemini-3.8-flash` → `gemini-3.6-flash` |
| Today's Smog Action | `gemini-3.5-flash-lite` → `gemini-3.1-flash-lite` → `gemini-2.5-flash` → `gemini-2.5-flash-lite` |

If every model fails, photo analysis asks you to try again, and the card says to check back later.

### Safety rules for the AI

- Household and travel choices come from a fixed list in `src/lib/types.ts`. The server ignores any other value, and nothing you type ever goes into a prompt.
- The prompts tell the model not to invent measurements and not to claim that an action reduces city-wide smog. The card's output is checked in code: only known categories, and at most one travel action.

## Tech stack

Next.js (App Router), React, TypeScript, Tailwind CSS, Google Gen AI SDK (`@google/genai`), `idb` for IndexedDB and `lucide-react` icons. AQI and weather data come from [Open-Meteo](https://open-meteo.com/), and reverse geocoding from [OpenStreetMap Nominatim](https://nominatim.org/).

### Tools used

| Stage | Tool |
|---|---|
| Product ideation | Google Gemini |
| Design | Google Stitch |
| Development planning | Google Antigravity |
| Coding | Google Antigravity |
| Models | Gemini 4 Hydrogen / Gemini 3.8 Flash |

## Getting started

You need Node.js and a Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey).

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` from the example, and set `GEMINI_API_KEY` in it:

   ```bash
   cp .env.example .env.local
   ```

   The key is used only on the server. Never give it a `NEXT_PUBLIC_` prefix.

3. Start the dev server and open http://localhost:3000:

   ```bash
   npm run dev
   ```

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with live reload |
| `npm run build` | Production build |
| `npm run start` | Serve the production build; run `npm run build` again after code changes |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Type check |

## Project structure

```
src/
  app/
    page.tsx                  Home screen: profile, AQI, card, upload, history
    api/aqi/route.ts          Live AQI by city or coordinates
    api/analyze/route.ts      Room photo analysis
    api/daily-action/route.ts Today's Smog Action
  components/                 UI pieces (OnboardingDialog, SmogActionCard, PhotoUploader, …)
  lib/
    types.ts                  Shared types and allowed household/travel values
    db.ts                     IndexedDB storage (scans, preferences, profile, card cache)
    server/geminiAnalyzer.ts  Photo analysis prompt and model fallback
    server/dailyActionAdvisor.ts  Daily card prompt, output checks and model fallback
docs/                         Work items, plans and screenshots
stitch-design/                Original UI design mock-ups
```

## Privacy

- Your profile, scans and daily card are stored only in your browser.
- Room photos, the outdoor AQI and your household and travel choices are sent to Google Gemini for analysis.
- Your city or location is sent to Open-Meteo and OpenStreetMap to look up air quality.

## Known limitations

- Advice is general guidance from an AI model, not medical advice.

## License

[Apache License 2.0](LICENSE)
