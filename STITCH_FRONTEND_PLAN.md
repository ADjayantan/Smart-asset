# Smart Asset Monitor — Frontend UX Plan

## Product decision

Build an authenticated, desktop-first administration application for an organisation managing 1,500 systems, plus a focused mobile-first page that opens when a system QR is scanned.

The interface should answer two questions quickly:

1. Which systems need attention now?
2. What is the complete condition and maintenance record of one system?

The MVP should contain eight screens. Reports, advanced user management, AI prediction, voice and offline sync can follow after the core flow works.

## Navigation structure

```text
Smart Asset Monitor
├── Overview
├── Systems
├── Maintenance
├── Alerts
├── QR Tags
└── Settings (phase 2)

Outside the main navigation
├── Sign in
└── Mobile QR scan result
```

The left navigation is collapsible. The top bar contains global system search, organisation name, last-sync state, notification bell and admin profile.

## Core pages

| Page | Purpose | Required content |
|---|---|---|
| 1. Sign in | Secure the organisation data | Organisation mark, email, password, remember me, forgot password, validation and loading state |
| 2. Overview dashboard | Let the organisation head understand health in five seconds | Total, healthy, needs-attention and overdue KPIs; status distribution; department comparison; maintenance queue; critical alerts; recent activity; last sync |
| 3. Systems inventory | Search and manage all 1,500 systems | Search, filters, sorting, server pagination, column chooser, saved view, row selection, bulk QR download, export, add system and clear empty/error states |
| 4. Admin system detail | Full workspace for one system | Identity, status, location, specs, last update, open issues, next service, assigned technician, QR card, maintenance timeline and admin actions |
| 5. Mobile QR result | Fast read-only inspection after scanning a tag | Large status, system identity, location, freshness, next maintenance, recent history and report-issue action; no desktop sidebar |
| 6. Maintenance | Plan and monitor preventive and corrective work | Due/overdue/scheduled/completed tabs, list/calendar switch, technician, due date, priority and service status |
| 7. Alerts | Triage automated notifications | Severity/type/date/read filters, unread badge, acknowledge, mark all read and deep link to affected system |
| 8. QR tag manager | Generate labels for 1,500 systems | Search/select systems, label preview, single/bulk generation, print sheet settings and download |

## Dashboard hierarchy

Keep the executive dashboard intentionally restrained:

1. **Primary KPIs:** Total systems, Healthy, Needs attention, Maintenance overdue.
2. **Secondary status strip:** Warning, Critical, In maintenance, Stale data, Open issues.
3. **Two useful charts only:** System condition distribution and department health comparison.
4. **Action sections:** Critical systems and upcoming maintenance.
5. **Context:** Last synced timestamp and recent activity.

Avoid filling the page with many equal-sized charts. The dashboard is an operational decision screen, not a decorative analytics page.

Use realistic sample values:

- Total systems: 1,500
- Healthy: 1,169
- Warning: 195
- Critical: 51
- In maintenance: 85
- Maintenance overdue: 51
- Open issues: 297
- Unread alerts: 8

## Systems inventory features

- Global search by system ID, name, serial number or location.
- Filters for condition, department, category, location, technician, open issues and maintenance due date.
- Sort by ID, condition, last updated, next maintenance and issue count.
- Server-side pagination with visible range such as “1–25 of 1,500”.
- Rows show system identity, department/location, condition, freshness, issues and next maintenance.
- Multi-select rows for QR download, export and technician assignment.
- Do not use a card grid on desktop; a compact table is more efficient for 1,500 records.
- On mobile, show a simplified list with search and a filter drawer.

## System detail structure

### Header

- System name and ID
- Condition badge with icon and text
- Department and location
- Last updated/freshness indicator
- Actions: Report issue, Schedule maintenance and Edit system

### Summary cards

- Current condition
- Open issues
- Next maintenance
- Assigned technician

### Tabs

- **Overview:** identity, configuration, usage and ownership
- **Issues:** open and resolved problems
- **Maintenance:** service schedule and history timeline
- **Audit log:** status/data changes and responsible user

### QR panel

- QR preview
- Download PNG
- Print label
- Copy secure system URL

The QR must contain only a secure URL or opaque asset identifier, never the full or sensitive system record.

## Mobile QR experience

The scanned page should not reuse the entire desktop admin shell. It is a focused, permission-aware mobile page.

Priority order:

1. System ID and current condition
2. Department and exact location
3. Last updated and data freshness
4. Next maintenance date
5. Open issue count
6. Last three maintenance records
7. Report issue button

Show dedicated states for invalid QR, unauthorised user, system not found, stale data, no connection and saved-for-later sync.

## Maintenance page

- Tabs: Overdue, Due soon, Scheduled and Completed.
- Default to a compact list; calendar is a secondary view.
- Each row contains system, due date, service type, priority, technician and status.
- Selecting a row opens a side panel with service notes and linked system history.
- Completion updates the maintenance history and condition everywhere through the shared API.

## Alerts page

- Severity: Critical, Warning and Information.
- Alert types: Critical condition, maintenance due, maintenance overdue, new issue, stale data and work completed.
- Filter by severity, type, read status and date.
- Actions: Acknowledge, mark read, mark all read and open affected system.
- Deduplicate repeated alerts for the same system and rule.

## Roles for the MVP

| Role | Access |
|---|---|
| Organisation Head | Read all summaries, systems, maintenance and alerts |
| Admin | Full head access plus editing, QR generation, scheduling and acknowledgement |
| Viewer | Safe QR system view and issue reporting only |

Technician work queues and advanced role management belong to phase 2.

## Required reusable components

- Collapsible sidebar
- Top bar and global search
- Notification bell
- KPI card
- Semantic condition badge
- Segmented status strip
- Filter bar and filter drawer
- Paginated data table
- QR label card
- System identity header
- Maintenance timeline
- Alert item
- Detail side panel
- Confirmation dialog
- Toast
- Skeleton loader
- Empty, error, offline, stale-data, unauthorised and not-found states

## Minimalist design rules

- Light neutral canvas and white surfaces.
- Dark navy/charcoal text and one cobalt-blue action colour.
- Green, amber, red and violet are reserved for semantic status.
- Inter for English UI and Noto Sans Tamil as the Tamil fallback.
- 8px spacing system; 12px cards; 8px controls.
- Subtle 1px borders and minimal shadows.
- No gradients, glassmorphism, 3D art, oversized illustrations or excessive rounded pills.
- Use outline icons, not emoji.
- Use colour plus icon and text for every condition.
- WCAG AA contrast, visible keyboard focus and at least 44px mobile touch targets.

## MVP boundary

Build now:

- The eight core screens
- Responsive dashboard and inventory
- Mobile QR result
- Search, filters, sorting and pagination
- QR generation/download/print UX
- Maintenance history and schedules
- In-app alerts
- Complete loading/error/empty/offline UI states

Add after the MVP:

- AI failure-risk score with an explanation
- Tamil/English switch and Tamil voice query
- Offline-first PWA scan and background sync
- Push, email or WhatsApp notifications
- Technician work-order board
- Reliability/downtime reports
- Bulk CSV import and advanced exports
- Dark mode

## Data rule

The overview, systems table, system detail, mobile QR page, maintenance view and alerts must all consume the same backend/API data. Always display the last-updated time. Never make the QR itself the source of system data.
