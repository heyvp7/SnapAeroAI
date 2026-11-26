---
name: Fresh Air Telemetry
colors:
  surface: '#faf8ff'
  surface-dim: '#d2d9f4'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f3ff'
  surface-container: '#eaedff'
  surface-container-high: '#e2e7ff'
  surface-container-highest: '#dae2fd'
  on-surface: '#131b2e'
  on-surface-variant: '#3e4850'
  inverse-surface: '#283044'
  inverse-on-surface: '#eef0ff'
  outline: '#6e7881'
  outline-variant: '#bec8d2'
  surface-tint: '#006591'
  primary: '#006591'
  on-primary: '#ffffff'
  primary-container: '#0ea5e9'
  on-primary-container: '#003751'
  inverse-primary: '#89ceff'
  secondary: '#006c49'
  on-secondary: '#ffffff'
  secondary-container: '#6cf8bb'
  on-secondary-container: '#00714d'
  tertiary: '#855300'
  on-tertiary: '#ffffff'
  tertiary-container: '#d88a00'
  on-tertiary-container: '#4a2c00'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#c9e6ff'
  primary-fixed-dim: '#89ceff'
  on-primary-fixed: '#001e2f'
  on-primary-fixed-variant: '#004c6e'
  secondary-fixed: '#6ffbbe'
  secondary-fixed-dim: '#4edea3'
  on-secondary-fixed: '#002113'
  on-secondary-fixed-variant: '#005236'
  tertiary-fixed: '#ffddb8'
  tertiary-fixed-dim: '#ffb95f'
  on-tertiary-fixed: '#2a1700'
  on-tertiary-fixed-variant: '#653e00'
  background: '#faf8ff'
  on-background: '#131b2e'
  surface-variant: '#dae2fd'
typography:
  display-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 48px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.015em
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 26px
    fontWeight: '600'
    lineHeight: 34px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  title-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 26px
  title-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 18px
  label-lg:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.03em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  margin: 2rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

This design system embodies a fresh, eco-friendly, and calm aesthetic tailored for an AI-powered indoor air quality and room health dashboard. It is designed for health-conscious homeowners, facility managers, and everyday occupants who rely on real-time environmental telemetry to make informed decisions about their living and working spaces.

The emotional response is one of effortless clarity and reassurance—evoking the sensation of crisp, clean air. To achieve this, the design system blends **Minimalism** with **Corporate / Modern** precision: generous whitespace, crisp white and soft slate surfaces, legible sans-serif typography, and purposeful, color-coded health indicators that communicate air quality at a glance without visual clutter.

## Colors

The palette is anchored in **light mode**, pairing crisp white (`#FFFFFF`) and soft slate (`#F8FAFC`, `#F1F5F9`) surfaces with deep slate (`#0F172A`) typography for high legibility and a clean, airy atmosphere.

- **Primary (`#0EA5E9` — Sky Blue):** Reserved for primary actions, active navigation states, interactive controls, and fresh airflow accents.
- **Secondary (`#10B981` — Emerald Green):** Indicates optimal indoor air quality, healthy room status, and low-priority/resolved states.
- **Tertiary (`#F59E0B` — Amber):** Signals moderate air quality alerts, medium-priority recommendations, and filter maintenance reminders.
- **Semantic Alert (`#EF4444` — Rose/Coral):** Used exclusively for high-priority warnings, unhealthy air quality thresholds, and critical sensor alerts.
- **Neutral (`#0F172A` — Deep Slate):** Forms the foundation for primary text, with muted slate (`#475569`, `#64748B`) for secondary labels and `#E2E8F0` for subtle 1px structural borders.

## Typography

The typographic hierarchy pairs **Plus Jakarta Sans** for headlines and large AQI/room metrics with **Inter** for body copy, data tables, and UI labels. Plus Jakarta Sans brings a welcoming, contemporary warmth to dashboard headers, while Inter delivers crisp, neutral legibility for dense telemetry and sensor readings.

- **Responsive Scaling:** Display and large headline roles scale down on mobile viewports (`display-lg-mobile`, `headline-lg-mobile`) to preserve breathing room and prevent wrapping issues on narrow screens.
- **Tabular Numerals:** Enable `tabular-nums` on all live sensor values (PM2.5, CO₂, VOCs, temperature, humidity) so fluctuating numbers remain aligned without layout shift.

## Layout & Spacing

The dashboard uses a **12-column fluid grid** with generous spacing to maintain an open, uncluttered feel.

- **Desktop (≥ 1024px):** 12 columns with `1.5rem` (`24px`) gutters and `2rem` (`32px`) outer canvas margins. Room cards and telemetry widgets typically span 3, 4, 6, or 12 columns.
- **Tablet (768px – 1023px):** 8 columns with `1.25rem` (`20px`) gutters and `1.5rem` (`24px`) outer margins. Multi-column metric rows reflow into 2-column grids.
- **Mobile (< 768px):** 4 columns with `1rem` (`16px`) gutters and `1rem` (`16px`) outer margins. Cards stack vertically with `space-md` (`1rem`) gaps.

Use `space-lg` (`1.5rem`) as the standard internal padding for dashboard cards and `space-md` (`1rem`) for gaps between related controls or list items.

## Elevation & Depth

Hierarchy is established through a combination of **low-contrast 1px outlines** and **soft, diffused ambient shadows** on crisp white surfaces over a soft slate canvas (`#F8FAFC`).

- **Base Cards & Containers:** Use a `#FFFFFF` surface with a subtle `1px solid #E2E8F0` border and a gentle ambient shadow (`0 4px 16px -2px rgba(15, 23, 42, 0.04)`).
- **Interactive Hover & Popovers:** Elevated menus, tooltips, and hovered room cards deepen slightly (`0 10px 24px -4px rgba(15, 23, 42, 0.08)`) while maintaining the crisp `1px` border.
- **Modals & Critical Alerts:** Sit at the highest tier with a soft backdrop scrim (`rgba(15, 23, 42, 0.25)`) and a diffused shadow (`0 20px 40px -8px rgba(15, 23, 42, 0.12)`).

## Shapes

The design system uses a **Rounded (`2`)** shape language to reinforce a friendly, approachable, and organic feel.

- **Default (`0.5rem` / `8px`):** Applied to buttons, input fields, dropdowns, and compact badges.
- **Large (`1rem` / `16px`):** Applied to room health cards, chart containers, and alert banners.
- **Extra Large (`1.5rem` / `24px`):** Applied to modal dialogs and hero summary panels.
- **Full Pill (`9999px`):** Used for live air-quality status chips and toggle switches.

## Components

- **Buttons:** Primary buttons use `#0EA5E9` fill with `#FFFFFF` text, `0.5rem` radius, and `label-lg` typography. Secondary buttons use `#FFFFFF` fill with a `1px solid #E2E8F0` border and `#0F172A` text.
- **Chips & Status Badges:** Pill-shaped (`9999px`) with soft tinted backgrounds and high-contrast text: Emerald (`#10B981` at 12% opacity) for *Good*, Amber (`#F59E0B` at 12% opacity) for *Moderate*, and Rose (`#EF4444` at 12% opacity) for *Unhealthy*.
- **Cards (Room & Sensor Telemetry):** White (`#FFFFFF`) surface, `1rem` radius, `1px solid #E2E8F0` border, soft ambient shadow, and `1.5rem` internal padding. Header displays room name, live AQI score, and status chip; body displays key metrics (PM2.5, CO₂, Humidity) in `tabular-nums`.
- **Lists:** Clean horizontal rows separated by `1px solid #F1F5F9` dividers, with `space-md` vertical padding and hover states shifting to `#F8FAFC`.
- **Input Fields:** `#FFFFFF` background, `1px solid #CBD5E1` border, `0.5rem` radius, and `#0EA5E9` focus ring (`2px` outer glow at 20% opacity).
- **Checkboxes & Radio Buttons:** `1px solid #CBD5E1` unselected border; `#0EA5E9` fill with `#FFFFFF` checkmark/dot when active.
- **AQI Gauges & Alert Banners:** Circular or linear progress meters use smooth color transitions across Emerald, Amber, and Rose. AI recommendation banners pair a soft tinted background with a `1px` colored left accent or full border and a clear action link.