# Smart Asset Monitor — Stitch Website Prompt

Copy and paste the following prompt directly into Google Stitch.

```text
Design a high-fidelity responsive ADMIN DASHBOARD WEBSITE called “Smart Asset Monitor” for an organisation that manages 1,500 computer systems.

Important platform rule:
- This must be a responsive website/web application, not a native Android or iOS app.
- The organisation head and administrator mainly use the website on a desktop or laptop browser.
- When a QR tag is scanned using any phone camera, the same website opens a responsive system-detail URL in the mobile browser.
- Do not design a marketing landing page. Design the actual authenticated working dashboard website.

Business objective:
Allow an organisation head to understand the condition of all 1,500 systems within five seconds, identify systems that need attention, receive maintenance notifications and open the complete record of one system through its unique QR code.

Create these responsive website pages:

1. ADMIN LOGIN PAGE
- Organisation logo and Smart Asset Monitor name.
- Email and password inputs.
- Remember me, forgot password, sign-in button.
- Validation, incorrect-password and loading states.
- Minimal two-column desktop layout that becomes one column on small screens.

2. OVERVIEW DASHBOARD PAGE
- Collapsible left sidebar.
- Compact top navigation with global search, organisation name, last synced time, notification bell and admin profile.
- Sidebar links: Overview, Systems, Maintenance, Alerts and QR Tags.
- Page heading: “System condition overview”.
- Four main KPI cards:
  - Total Systems: 1,500
  - Healthy: 1,169
  - Needs Attention: 246
  - Maintenance Overdue: 51
- Compact secondary status row:
  - Warning: 195
  - Critical: 51
  - In Maintenance: 85
  - Open Issues: 297
  - Unread Alerts: 8
- One simple system-condition distribution chart.
- One department-health comparison chart.
- Critical systems table with System ID, Name, Department, Condition, Open Issues and View action.
- Upcoming maintenance list grouped into Overdue, Today and Next 7 Days.
- Recent activity list and last-updated timestamp.

3. ALL SYSTEMS PAGE
- Efficient enterprise data table suitable for 1,500 records.
- Search by system ID, name, serial number or location.
- Filters for condition, department, category, location, technician and maintenance date.
- Sortable columns and server-side pagination such as “1–25 of 1,500”.
- Columns: System, Department, Location, Condition, Last Updated, Issues, Next Maintenance, Technician and Actions.
- Row selection for bulk QR generation and export.
- Add System button, Export button and Bulk QR button.
- Loading skeleton, empty results and API error states.

4. ADMIN SYSTEM DETAIL PAGE
- System name, system ID, condition, department, location and last-updated freshness.
- Actions: Report Issue, Schedule Maintenance and Edit System.
- Summary cards: Current Condition, Open Issues, Next Maintenance and Assigned Technician.
- Tabs: Overview, Issues, Maintenance History and Audit Log.
- Overview details: serial number, category, operating system, usage hours and configuration.
- Maintenance history displayed as a clean chronological timeline.
- Right-side QR panel with unique QR preview, system URL, Download PNG, Print Label and Copy Link.
- The QR must contain only a secure website URL or unique system ID, never the complete system data.

5. RESPONSIVE QR SYSTEM PAGE
- This is still a WEBSITE PAGE, not a native mobile-app screen.
- It opens in a phone browser after scanning a QR, using a URL such as /assets/SYS-0001.
- Do not show the full desktop sidebar on a small screen.
- Show system ID, system name and current condition prominently.
- Show department, exact location, last-updated freshness, next maintenance and open issues.
- Show the three latest maintenance records.
- Primary action: Report Issue.
- Secondary action: View Full History.
- Include invalid QR, system not found, unauthorised, stale-data and no-internet states.

6. MAINTENANCE PAGE
- Tabs: Overdue, Due Soon, Scheduled and Completed.
- Compact list view with optional calendar toggle.
- Show system, maintenance type, due date, priority, assigned technician and status.
- Clicking a row opens a right-side panel containing service details and actions.

7. ALERTS PAGE
- Notification list for Critical, Warning and Information alerts.
- Filters for read status, severity, alert type and date.
- Each notification displays the affected system, cause, time, Acknowledge action and View System link.
- Include Mark All Read and a useful empty state.

8. QR TAG MANAGEMENT PAGE
- Search and select systems from a compact table.
- Preview a practical monochrome QR label.
- Label contains QR, System ID, short system name and organisation name.
- Select label size and A4 print-sheet layout.
- Generate, Download and Print actions.
- Display the number of selected systems clearly.

Minimalist website design direction:
- Professional, calm, trustworthy and precise enterprise dashboard.
- Light neutral #F7F8FA page background.
- White cards and panels.
- Dark #111827 primary text and #475569 secondary text.
- Cobalt blue #2563EB for primary actions, active navigation and links.
- Green, amber, red and violet only for Healthy, Warning, Critical and Maintenance conditions.
- Inter typography with Noto Sans Tamil fallback.
- 8px spacing system, 12px card radius and 8px form-control radius.
- Subtle #E2E8F0 borders and very restrained shadows.
- Use consistent outline icons, not emojis.
- Use icon, label and colour together for every system condition.
- No gradients, glassmorphism, neon, 3D graphics, oversized illustrations or decorative charts.
- Keep the data table compact and readable.
- Use generous whitespace only where it improves hierarchy; do not make operational pages unnecessarily large.

Responsive behaviour:
- Main desktop design width: 1440px.
- Tablet width: 768px with collapsed sidebar.
- Phone width: 390px with top navigation and filter drawers.
- Admin data tables may become simplified lists on phones.
- The QR system page must be especially clear and fast in a phone browser.

Accessibility and states:
- WCAG AA colour contrast.
- Visible keyboard focus.
- Minimum 44px touch targets on small screens.
- Hover, focus, selected, disabled and loading states.
- Reusable skeleton loader, empty state, error state, offline state, stale-data state, unauthorised state, confirmation dialog and toast.

Use realistic sample data such as:
- SYS-0001
- Computer Science Department
- Lab A
- Warning
- 2 open issues
- Technician Arun Kumar
- Next maintenance 25 July 2026

Generate all pages as one consistent responsive website design using reusable components and the same design system. Arrange the screens clearly on the Stitch canvas and connect the important website flows:
- Dashboard critical count -> filtered Systems page -> System Detail.
- Notification bell -> Alerts page -> affected System Detail.
- Systems selection -> QR Tags page -> print confirmation.
- QR URL -> responsive System page -> Report Issue success state.

Do not generate a native mobile app, ecommerce website, social feed or marketing homepage.
```

## Final Stitch refinement prompt

```text
Review this entire project strictly as a responsive admin dashboard WEBSITE. Remove any native-mobile-app patterns, marketing sections, gradients, glass effects, decorative illustrations, excessive shadows and inconsistent card styles. Preserve a 1440px desktop administration experience, a clean tablet layout and a focused 390px responsive browser page for QR scans. Make every screen use the same sidebar, top bar, colours, typography, spacing, status badges, tables and form controls.
```
