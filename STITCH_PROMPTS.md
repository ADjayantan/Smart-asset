# Smart Asset Monitor — Google Stitch Prompts

## Recommended Stitch workflow

1. Create a new Stitch project.
2. Add `DESIGN.md` as design-system context.
3. Paste the master prompt below.
4. Generate the Overview screen first.
5. Add each remaining screen with the focused follow-up prompts.
6. Connect the screens into the listed prototype flows.
7. Run the final refinement prompt before exporting.

Generating one important screen at a time usually gives more control than asking for every screen in one pass.

## Master prompt — paste this first

```text
Design a high-fidelity responsive web application called “Smart Asset Monitor” for an educational institution or organisation that manages 1,500 computer systems and technical assets.

This is not a marketing website. It is an authenticated operational admin product used daily by an organisation head and an asset administrator. Its main business goal is to let the user understand system health within five seconds, identify what needs attention, and drill into the live condition and complete maintenance history of any individual system. A viewer can also scan a QR tag and open a safe, focused mobile record for that one system.

Create a consistent product design system and these core screens:
1. Sign in
2. Executive overview dashboard
3. All systems inventory
4. Admin system detail workspace
5. Mobile QR scan result
6. Maintenance management
7. Notification centre
8. QR tag manager

Primary desktop layout:
- 1440px desktop frame with a collapsible left sidebar and a compact top bar.
- Sidebar navigation: Overview, Systems, Maintenance, Alerts and QR Tags.
- Top bar: global system search, organisation name, last-sync indicator, notification bell and admin profile.
- Keep navigation and information architecture identical across the admin screens.

Visual direction:
- Calm, trustworthy, precise and professional minimalist enterprise UI.
- Light neutral #F7F8FA page background, white surfaces, dark #111827 text and cobalt blue #2563EB as the primary action colour.
- Reserve green, amber, red and violet only for Healthy, Warning, Critical and Maintenance status semantics.
- Use Inter for interface text with Noto Sans Tamil as fallback.
- Use an 8px spacing system, 12px card radius, 8px control radius, subtle 1px #E2E8F0 borders and extremely restrained shadows.
- Use clean outline icons from a consistent icon set. Never use emoji as UI icons.
- No gradients, glassmorphism, neon effects, 3D elements, oversized illustrations, decorative charts or excessive pill shapes.
- Use colour together with icon and text; never communicate system condition using colour alone.
- Dense enough for operational data, but with clear grouping and comfortable whitespace.

Overview dashboard requirements:
- Main heading “System condition overview”, organisation context and last-synced timestamp.
- Four primary KPI cards: Total systems 1,500; Healthy 1,169; Needs attention 246; Maintenance overdue 51.
- A secondary compact status strip for Warning 195, Critical 51, In maintenance 85, Open issues 297 and Unread alerts 8.
- One simple system-condition distribution visual and one department-health comparison visual.
- A prominent “Critical systems” table with system ID, name, department, condition, open issues and a View action.
- An “Upcoming maintenance” list grouped into overdue, today and next seven days.
- A compact recent-activity feed.
- Make the dashboard answer “What needs attention now?” without visual clutter.

All systems inventory requirements:
- Compact enterprise table designed for 1,500 records, not a desktop card grid.
- Search by system ID, system name, serial number or location.
- Filters for condition, department, category, location, technician and maintenance due date.
- Sortable columns, a column chooser, row selection, bulk QR download, export and Add system.
- Columns: System, Department and location, Condition, Last updated, Open issues, Next maintenance, Technician and row actions.
- Server pagination with page size and “1–25 of 1,500”.
- Include loading skeleton, no-results and API-error states.

Admin system detail requirements:
- Header with system name, ID, condition badge, department, location and freshness.
- Actions: Report issue, Schedule maintenance and Edit system.
- Four compact summary cards: Current condition, Open issues, Next maintenance and Assigned technician.
- Tabs: Overview, Issues, Maintenance and Audit log.
- Overview contains serial number, category, operating system, usage hours and last updated.
- Maintenance contains a clean chronological service timeline.
- A right-side QR panel shows the unique tag, secure URL, Download PNG and Print label actions.
- Never place full system data inside the QR; it represents only a secure system URL or opaque ID.

Mobile QR scan result requirements:
- Create a separate 390px mobile frame without the desktop sidebar.
- Large system ID, name and semantic condition at the top.
- Show department, exact location, last-updated freshness, next maintenance and open issues in a scannable hierarchy.
- Show only the three most recent maintenance records initially.
- Primary action is Report issue; secondary action is View full history.
- Include invalid QR, unauthorised, not found, stale data and offline states.

Maintenance requirements:
- Tabs for Overdue, Due soon, Scheduled and Completed.
- Default compact list with an optional calendar toggle.
- Each item shows system, service type, due date, priority, assigned technician and status.
- Selecting an item opens a right side panel with service details, notes, linked system and actions.

Notification centre requirements:
- Filter by unread/read, severity, alert type and date.
- Critical, warning and informational alert styles.
- Each alert shows affected system, clear cause, timestamp, acknowledge action and deep link to the system.
- Include Mark all read and useful empty state.

QR tag manager requirements:
- Search and filter systems, select single or multiple rows, preview a QR label, choose label size and create an A4 print sheet.
- Actions for Generate, Download and Print.
- Clearly show how many labels are selected.

Interaction and accessibility requirements:
- Desktop-first admin screens and mobile-first QR scan screen.
- WCAG AA contrast, visible keyboard focus, semantic labels and 44px minimum mobile touch targets.
- Include hover, focus, selected, disabled and loading states.
- Include toast, confirmation dialog, empty, error, offline, stale-data, unauthorised and not-found patterns.
- Use realistic system data such as SYS-0001, Electronics Department, Server Room, Warning, 2 open issues and 25 Jul 2026 next maintenance.
- Reuse the same components and design tokens on every screen.

Produce polished, implementation-ready screens and arrange them on the canvas as one coherent product. Do not add social feeds, marketing content, ecommerce patterns or unrelated AI decoration.
```

## Focused screen prompts

Use these after the master prompt when a screen needs more control.

### 1. Overview dashboard

```text
Using the established Smart Asset Monitor design system, generate the 1440px executive Overview dashboard. Prioritise the four KPI cards, critical systems table and upcoming maintenance queue. Use only two restrained data visualisations. Keep the dashboard calm, dense and decision-oriented. Use realistic data for 1,500 systems. Add last-synced state, unread alert count, loading skeleton, empty state and API-error state. Do not add gradients, decorative illustrations or extra charts.
```

### 2. Systems inventory

```text
Generate the All Systems screen for 1,500 records using the same shell and design system. Use a compact, highly readable data table with global search, filter controls, sortable columns, row selection, server pagination, column chooser, bulk QR download, export and Add system. Show status with icon, text and colour. Include no-results, loading and failure variations. Also create a 390px mobile list version with search and a filter drawer.
```

### 3. Admin system detail

```text
Generate the admin workspace for SYS-0001. Use a clear identity header, semantic condition badge, freshness, department and location. Add actions for Report issue, Schedule maintenance and Edit system. Include four summary cards and tabs for Overview, Issues, Maintenance and Audit log. Show an accessible maintenance-history timeline and a right QR panel with download, print and copy-link actions. Make it information-dense but minimalist.
```

### 4. Mobile QR result

```text
Generate a focused 390px mobile page opened after scanning the QR for SYS-0001. Do not show the desktop sidebar. Put system identity, condition, exact location and data freshness first. Then show next maintenance, open issues and the three most recent service records. Add a strong Report issue action and a secondary View full history action. Create variants for invalid QR, unauthorised user, system not found, stale data and offline saved-for-sync.
```

### 5. Maintenance

```text
Generate the Maintenance screen using the same desktop shell. Add Overdue, Due soon, Scheduled and Completed tabs, a list/calendar toggle and an efficient service table. Selecting a record should open a right-side detail panel with system link, technician, checklist, notes and service status. Make overdue work visually clear without filling the page with red.
```

### 6. Notification centre

```text
Generate the Alerts screen with unread, severity, type and date filters. Create compact critical, warning and information rows with affected system, cause, timestamp, acknowledge action and system deep link. Add Mark all read, pagination and a useful empty state. Repeated alerts from the same system should appear visually grouped, not duplicated as noise.
```

### 7. QR tag manager

```text
Generate the QR Tags screen for an administrator managing 1,500 systems. Use a searchable selectable table on the left and a live QR label preview on the right. Include single/bulk generation, selected count, label size, A4 print-sheet layout, Download and Print. Keep labels practical and monochrome with system ID, short name and organisation name.
```

### 8. Sign in

```text
Generate a restrained sign-in screen for Smart Asset Monitor. Use a simple two-column desktop composition that becomes a single-column mobile layout. The form needs email, password, remember me, forgot password, validation, loading and invalid-credentials states. Avoid stock illustrations and marketing copy; use a subtle organisation identity panel and a trustworthy operational tone.
```

## Prototype connections

```text
Connect these flows in Play mode:
1. Overview critical KPI -> filtered Systems list -> SYS-0001 detail.
2. Alert bell -> Notification centre -> affected system detail -> acknowledge alert.
3. Maintenance overdue item -> maintenance detail side panel -> system detail.
4. Systems row selection -> QR Tags -> label preview -> print confirmation.
5. QR scan result -> Report issue -> success state.
```

## Final refinement prompt

```text
Review the entire Smart Asset Monitor canvas as one product. Remove visual noise, unnecessary cards, gradients, excessive shadows, decorative illustrations and inconsistent radii. Align every screen to the imported design tokens, the same sidebar and top bar, an 8px spacing system and consistent table density. Verify that every condition uses icon plus text plus colour, every interactive control has hover/focus/disabled states, and all key screens include loading, empty, error and offline patterns. Preserve the desktop efficiency of the admin app and the mobile simplicity of the QR result.
```
