# Smart Asset Monitor

A responsive organisation asset-monitoring website built from the strongest ideas in the supplied Google Stitch designs. It gives an organisation head one operational view of 1,500 systems, then connects every system to its own QR-accessible record.

## Included

- Executive overview with condition totals, critical systems, maintenance queue, department health and recent activity
- Searchable/filterable 1,500-system inventory with pagination, CSV export and bulk selection
- Full system record with issues, maintenance history, audit information and a genuine QR code
- Maintenance workspace with 421 deterministic tasks, status tabs, filters and task detail
- Notification centre with severity/read filters and working mark-read actions
- QR tag manager with genuine QR previews, PNG download and printable label sheets
- Responsive public scan page at `/scan/:assetId`
- Saved system details and an on-device issue-report queue for low-connectivity use
- Production service worker for repeat-visit app-shell availability
- Demo login/session protection for administrator routes
- Shared TypeScript models and an Express API ready for the Point 2 data integration

## Run locally

```bash
npm install
npm run dev
```

- Login: `http://localhost:5173/login`
- Admin dashboard: `http://localhost:5173`
- Public QR example: `http://localhost:5173/scan/SYS-0029`
- API: `http://localhost:4000/api`

Demo sign-in accepts any valid email and any password with at least six characters.

## Live demo

- GitHub Pages: `https://adjayantan.github.io/Smart-asset/`
- The Pages build runs the deterministic demo API in the browser, so the dashboard, system search, maintenance, alerts and QR scan pages work without a hosted Node server.
- The built site is published from the `gh-pages` branch.

For a phone-scanning presentation, run or deploy the website on an address the phone can reach. A QR generated from `localhost` points to the scanning phone's own device and will not open the laptop-hosted site.

## Main routes

| Route | Purpose |
| --- | --- |
| `/` | Organisation overview |
| `/systems` | Complete system inventory |
| `/assets/:assetId` | Administrator system record |
| `/maintenance` | Maintenance planning and work queue |
| `/notifications` | Automated alert centre |
| `/qr-tags` | QR generation and label printing |
| `/scan/:assetId` | Public, mobile-first QR system record |
| `/login` | Demo administrator sign-in |

## Architecture

```text
apps/web                     apps/api
React website               Express API
  |                            |
  +-------- HTTP /api ---------+
                               |
                       service + demo data
                               |
                    Point 2 database later

packages/shared
Shared asset, maintenance, notification and dashboard types
```

## Point 2 integration contract

Replace `apps/api/src/data/demo-data.ts` while preserving these endpoints:

- `GET /api/dashboard/summary`
- `GET /api/dashboard/departments`
- `GET /api/dashboard/activity`
- `GET /api/assets`
- `GET /api/assets/meta/departments`
- `GET /api/assets/:assetId`
- `GET /api/maintenance`
- `GET /api/maintenance/summary`
- `GET /api/maintenance/:taskId`
- `GET /api/notifications`
- `PATCH /api/notifications/:notificationId/read`

The QR stores only an access URL containing the system ID, not the full record. Creating systems, editing records, scheduling maintenance and delivering queued issue reports are intentionally local/demo interactions until Point 2 write endpoints are connected.

## Original planning files

- `STITCH_FRONTEND_PLAN.md` — page map, scope and MVP boundary
- `STITCH_PROMPTS.md` — Google Stitch master and focused page prompts
- `STITCH_WEBSITE_PROMPT.md` — website-only Stitch prompt
- `DESIGN.md` — minimalist design tokens and rationale
