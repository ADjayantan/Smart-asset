---
version: "alpha"
name: Smart Asset Monitor Minimal
description: A calm, precise and accessible enterprise interface for monitoring system health and maintenance.
colors:
  primary: "#2563EB"
  primary-hover: "#1D4ED8"
  on-primary: "#FFFFFF"
  background: "#F7F8FA"
  surface: "#FFFFFF"
  surface-subtle: "#F1F5F9"
  text-primary: "#111827"
  text-secondary: "#475569"
  border: "#E2E8F0"
  focus: "#1D4ED8"
  healthy-background: "#DCFCE7"
  healthy-text: "#166534"
  warning-background: "#FEF3C7"
  warning-text: "#854D0E"
  critical-background: "#FEE2E2"
  critical-text: "#991B1B"
  maintenance-background: "#EDE9FE"
  maintenance-text: "#5B21B6"
typography:
  h1:
    fontFamily: "Inter, Noto Sans Tamil, sans-serif"
    fontSize: 2rem
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: -0.02em
  h2:
    fontFamily: "Inter, Noto Sans Tamil, sans-serif"
    fontSize: 1.25rem
    fontWeight: 700
    lineHeight: 1.3
  h3:
    fontFamily: "Inter, Noto Sans Tamil, sans-serif"
    fontSize: 1rem
    fontWeight: 600
    lineHeight: 1.4
  body-md:
    fontFamily: "Inter, Noto Sans Tamil, sans-serif"
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: "Inter, Noto Sans Tamil, sans-serif"
    fontSize: 0.75rem
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Inter, Noto Sans Tamil, sans-serif"
    fontSize: 0.75rem
    fontWeight: 600
    lineHeight: 1.4
  metric:
    fontFamily: "Inter, Noto Sans Tamil, sans-serif"
    fontSize: 1.75rem
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: -0.02em
rounded:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  full: 999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: 12px
    height: 40px
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: 12px
    height: 40px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.md}"
    padding: 24px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: 12px
    height: 40px
  sidebar:
    backgroundColor: "{colors.surface-subtle}"
    textColor: "{colors.text-secondary}"
    typography: "{typography.body-md}"
  table-divider:
    backgroundColor: "{colors.border}"
    textColor: "{colors.text-primary}"
    height: 1px
  focus-indicator:
    backgroundColor: "{colors.focus}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.xs}"
    size: 2px
  badge-healthy:
    backgroundColor: "{colors.healthy-background}"
    textColor: "{colors.healthy-text}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: 8px
  badge-warning:
    backgroundColor: "{colors.warning-background}"
    textColor: "{colors.warning-text}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: 8px
  badge-critical:
    backgroundColor: "{colors.critical-background}"
    textColor: "{colors.critical-text}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: 8px
  badge-maintenance:
    backgroundColor: "{colors.maintenance-background}"
    textColor: "{colors.maintenance-text}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: 8px
---

## Overview

Smart Asset Monitor should feel like a dependable operations console: calm enough for continuous use, precise enough for maintenance decisions and efficient enough for 1,500 records. The interface is data-led rather than decorative. Visual hierarchy must always favour exceptions, overdue work and the next useful action.

The desktop admin experience is compact and information-rich. The QR scan result is a separate, focused mobile experience. Both use the same visual language and status semantics.

## Colors

The palette uses high-contrast neutrals and one cobalt action colour.

- **Primary:** Cobalt blue is reserved for interactive actions, links, focus and selected navigation.
- **Background and surfaces:** A very light neutral canvas separates white operational surfaces without heavy shadows.
- **Text:** Near-black is used for essential content; slate is for supporting metadata.
- **Status:** Green, amber, red and violet are exclusively semantic. Always pair them with an icon and text label.
- **Borders:** Use subtle neutral borders to group tables, cards and controls.

Do not introduce decorative accent colours. Do not use gradients or translucent glass surfaces.

## Typography

Inter provides compact, highly legible English UI text. Noto Sans Tamil is the fallback for Tamil labels and content. Headings are confident but not oversized. Data-table text remains at least 14px on desktop; mobile body text remains at least 16px where sustained reading is required.

Use tabular numerals for KPI values, dates, asset IDs and counts when supported. Avoid all-caps except short eyebrow labels and compact table headers.

## Layout & Spacing

Use an 8px spacing system. Desktop frames target 1440px with a collapsible 240px sidebar, compact top bar and a content max width that permits readable tables. Use 24px internal card padding and 24–32px between major sections.

Tables may be dense, but never cramped. Preserve stable column alignment, sticky headers where useful and clear row hover/selection. On mobile, replace complex filter rows with a filter drawer and prioritise condition, identity and next action.

## Elevation & Depth

Prefer 1px borders over shadows. Cards may use a very soft, low-opacity shadow only when separation from the canvas is otherwise unclear. Side panels, dialogs and menus can use one stronger but still restrained elevation level.

Never layer multiple shadows, glow effects or glass blur.

## Shapes

Cards use 12px corners. Inputs and buttons use 8px corners. Full pills are reserved for short status badges, filters and counts; they are not the default shape for every control. Tables remain structurally rectangular.

## Components

- **Sidebar:** Collapsible, quiet neutral treatment, clear selected state and consistent outline icons.
- **Top bar:** Global search, organisation context, last sync, alerts and profile. Keep it compact.
- **KPI cards:** One label, one strong value and optional short trend/context. Avoid mini charts inside every card.
- **Status badge:** Always show icon, text and semantic colour.
- **Data table:** Primary tool for 1,500 systems; support search, filter, sort, selection and pagination.
- **Charts:** Use at most two on the Overview page. Direct labels are preferred to legends.
- **QR card:** Monochrome tag with asset ID, short name and organisation identity. QR contrast must remain high.
- **Timeline:** Clear dates, service action, technician and notes with restrained connectors.
- **Alerts:** Emphasise cause and action rather than large coloured containers.
- **Feedback:** Use skeletons for loading, inline recovery for errors, toasts for completion and confirmation dialogs for destructive changes.

All controls require hover, focus, active, disabled and loading states. Keyboard focus must be visible. Mobile touch targets must be at least 44px.

## Do's and Don'ts

### Do

- Make critical and overdue work discoverable within five seconds.
- Show “last updated” wherever condition data is displayed.
- Use realistic asset IDs, departments, dates and maintenance records.
- Keep the desktop table efficient and the mobile QR page focused.
- Include loading, empty, error, offline, stale-data, unauthorised and not-found states.
- Reuse one component and token system across every screen.

### Don't

- Do not use gradients, glassmorphism, neon, 3D imagery or oversized illustrations.
- Do not add decorative charts or equal visual weight to every metric.
- Do not use colour alone to indicate condition.
- Do not place complete system information inside the QR code.
- Do not reuse the full desktop admin shell on the QR mobile result.
- Do not hide essential actions inside ambiguous icon-only menus.
