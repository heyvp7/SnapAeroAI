# Work item: One-time onboarding popup and household profile

## Context

SnapAeroAI is a Next.js (App Router, TypeScript, Tailwind) PWA. A user uploads up to `MAX_PHOTOS` (2) room photos, Gemini returns tasks, and results are stored in IndexedDB.

Challenge statement:

> Create a GenAI-powered assistant that helps families and communities navigate severe winter smog and urban air pollution. The application should suggest low-emission daily routines, indoor air quality hacks, and sustainable alternatives tailored to their location and lifestyle, while clearly explaining the direct impact of their choices.

This is a learning project. Keep the change small and readable.

## Goal

Collect city, household type and usual travel once, store them on the device, and use them to tailor the analysis. The photo flow stays as it is.

```
Set up SnapAeroAI (once)

City
[ Type your city          ]  [Use my location]

Who lives here?
[Family with kids/elderly]  [Shared flat / bachelors]  [Other]

How do you usually travel?
[Motorbike/Scooter]  [Car]  [Public transport]  [Walk/Cycle]

Saved on this device. Your answers are sent with your photos to the AI to tailor advice.

[Skip for now]                        [Save]
```

## Requirements

### Popup
- Shows on first load only. Read IndexedDB first, then decide, so it never flashes for returning users.
- Every field is optional. **Skip for now** and Escape both close it and are remembered, so it does not reappear.
- Existing users with no profile see it once, with their saved city filled in.
- If IndexedDB is unavailable, the app must still work.

### City
- Free-text input, not the fixed six-city list.
- Check the city exists before saving, using the existing `GET /api/aqi?city=` (404 means not found). Show the error inline and keep the popup open.
- Request browser location only when **Use my location** is tapped. If denied, the user can still type a city.
- After saving, the home screen shows live AQI for that city.

### Edit later
- An **Edit profile** button on both phone and desktop that reopens the popup with saved values. The current Settings panel shows only on phones.
- The city dropdown in Settings must not conflict with the profile city. Replacing it with the Edit profile button is fine.

### Storage
- Use the existing `preferences` store in `src/lib/db.ts` (`city` is already there). No database version change.
- Store the household and travel values, plus a flag that onboarding was seen.

### Analysis
- Define the allowed household and travel values once, shared by client and server (as `MAX_PHOTOS` is in `src/lib/types.ts`).
- Send them with the photos to `POST /api/analyze`.
- The server accepts only the listed values and ignores anything else. Never put free text from these fields into the prompt.
- Add them to the Gemini prompt in `src/lib/server/geminiAnalyzer.ts`, so tasks fit the household. Travel cannot be seen in a photo, so at most one task should be about travel.
- The prompt must not invent measurements or claim to reduce city smog.

### Accessibility and mobile
- Use a proper modal dialog (native `<dialog>` with `showModal()` is enough): labelled title, focus kept inside, focus returned on close.
- Choices are real radio groups with visible labels.
- Errors and loading states are announced to screen readers.
- Touch targets at least 44px. Fits 375px width and scrolls when the keyboard is open.

### Testing
- There are no tests yet. Add a test runner (Vitest suggested) and an `npm test` script.
- Cover: validation of household and travel values, prompt building with and without a profile, and saving and reading the profile.
- Tests must not call Gemini or external APIs.

## Out of scope
"Today's Smog Action" card, chat, sharing, notifications, AQI forecast, "after" photo check, rate limiting and security headers.

## Constraints
- Do not read, print or commit `.env.local`.
- Leave the Gemini model name as it is.
- Check `git status` first. There may be uncommitted work (2-photo limit, mobile accessibility fixes) that must be kept.
- Do not commit or push unless asked.

## Done when
- [ ] First visit shows the popup; Save and Skip both stop it reappearing after reload.
- [ ] An unknown city shows an error; a valid city shows live AQI.
- [ ] Edit profile works on phone and desktop.
- [ ] Analysis works with a full, partial or empty profile.
- [ ] The popup works with keyboard only and at 375px width.
- [ ] `npm test`, `npx tsc --noEmit`, `npm run lint` and `npm run build` pass. There is one known `<img>` lint warning.
- [ ] The final report says what was not verified.

## Status (2026-11-28)
- Steps 1–4 done (storage, popup, Edit profile, profile sent to analysis).
- Tests (step 5) deferred by the owner; checked manually for now.

## Phase 2: Today's Smog Action card

Moved into scope by the owner after Phase 1.

- One text-only call to a new `POST /api/daily-action` using `gemini-3.1-flash-lite`. Photo analysis keeps its own model; the two are not mixed.
- Sent only when live AQI is available and household or travel is set. Input is the AQI number and the allowed household/travel values only (no city name, no free text).
- Runs in the background after Save or on page load; it never blocks the popup or photo upload. On failure the card is hidden.
- Result cached in the `preferences` store (key `dailyAction`) for the day. Cache key: local date + household + travel + AQI band. No database version change.
- Output: about 3 actions, each with a short "why it helps you". No invented numbers, no claims about reducing city smog.
- Tests deferred along with step 5.
- Travel "Bike/Car" split into Motorbike/Scooter and Car (owner decision). A saved old "Bike/Car" answer is dropped and the popup is shown once more.
- The card's system instruction follows the owner-supplied rules. The prompt sends fixed codes (for example `PUBLIC_TRANSPORT`, `UNKNOWN`), defined next to the labels in `src/lib/types.ts`.
- Models (owner decision, overrides "leave the Gemini model name"): photo analysis tries `gemini-4-hydrogen`, then `gemini-3.8-flash`, then `gemini-3.6-flash`. The Smog Action card tries `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`, `gemini-2.5-flash`, `gemini-2.5-flash-lite`, and shows "check back later" if all fail.
