# NetraTrack

**Criminal Intelligence and Movement Tracking System** · Angular 22 · English and हिन्दी

[Launch the live demo](https://criminal-intelligence-tracker.vercel.app/login) · [Run locally](#run-locally) · [Explore the architecture](#application-layout) · [Run the tests](#verification)

NetraTrack lets trainees follow a fictional case from a recorded sighting to its map waypoint,
inspect gaps in a timeline and practice independent approvals. Six demo roles show how a
posting or assignment changes the records and actions available to each officer.

![NetraTrack command center showing synthetic locations, alerts and recent activity](docs/screenshots/dashboard.png)

**RESTRICTED // LAW ENFORCEMENT SENSITIVE — DEMONSTRATION WITH SYNTHETIC DATA ONLY**

This Angular 22 standalone application runs a local training exercise. All names, badges, incidents, references, case records and routes are synthetic. Never enter personal information, operational intelligence or actual evidence. There are no external police data feeds or real dispatches.

## A two-minute walkthrough

1. On the [live login page](https://criminal-intelligence-tracker.vercel.app/login), select **SP / DCP** and choose **Authenticate**. The role fills in the demo details.
2. Select **Review sightings**. Choose **Gaps ≥ 48 h** and pick a highlighted daily count for **BLUE KITE**. If the period is empty, select **30D** or move to an earlier period.
3. Star a report, open **Show on map** and compare the popup with the numbered timeline. Go back to see the same filters and open **Flagged**.
4. Log out from the profile menu and repeat as **Beat Constable**. The available records and personal flags change with the officer.

| Daily counts and report filters | Selected waypoint and replay |
| --- | --- |
| [![Review of sightings by date and subject](docs/screenshots/sightings.png)](docs/screenshots/sightings.png) | [![Dark tactical map showing the selected report](docs/screenshots/route.png)](docs/screenshots/route.png) |

[See all six role portraits](docs/screenshots/login.png) · [View the Hindi phone layout](docs/screenshots/mobile-hi.png)

## Run locally

Use Node.js 24.15.0 and npm. Clone [the public repository](https://github.com/ArjunKhade/criminal-intelligence-tracker) and run these commands from the folder containing `package.json`. On macOS or Linux use `npm` in place of `npm.cmd`. No database, service keys or environment file are required.

```powershell
npm.cmd ci
npm.cmd start
```

Open [the local login screen](http://localhost:4200/login). Choose any of the 6 demo roles and select **Authenticate**. Role selection supplies the fictional sign-in values. If you enable two-step verification, use the training code shown on screen.

|Badge|Role|Default scope|Key actions|
|---|---|---|---|
|SYN-101|Super Admin|National|Manage postings, request deletion, review audit, open sealed dossiers with reason|
|SYN-102|SP / DCP|Mumbai|Register, update, log sightings, approve LOC & evidence decisions, district zones, reasoned sealed access|
|SYN-103|SHO / PI|MH-SYN-A|Station profiles, drafts, status approvals and diary remarks|
|SYN-104|IO / SI|Assigned and station|Draft registration, diary, evidence, CDR/IPDR sightings with auth ref, request status changes|
|SYN-105|Beat Constable|Assigned beat|Active route, field sighting, note, media draft|
|SYN-106|Auditor|Assigned records, state audit|Read dossiers and queue, PDF and audit CSV|

The full role/action matrix is in [policy.ts](src/app/core/policy.ts). Permission digits refer to the zero-based role order in [user.model.ts](src/app/core/models/user.model.ts). The central product name, labels and banner are in APP_CONSTANTS. Use **हिन्दी** or **EN** on the login screen or in the toolbar to switch the interface language. The browser remembers the selection across reloads. Names, identifiers, original form values, file exports and map-provider tiles retain their source language.

## Try the exercise

1. Use **SP / DCP** and select **Blue Kite** and **Iron Fox** in Subject registry. Compare them on the tactical map. Open **Intersections** to inspect the paired Pune observations. Four observations can describe one encounter. Neither proximity nor a projection establishes contact.
2. Replay the route with Space. F expands the map. Use the layers menu to show density or the four-hour straight-line estimate. The ±40 km circle is illustrative. A dwell flag means nearby samples more than two hours apart, without proof of continuous presence.
3. Log a sighting for Iron Fox near 17.38, 78.48. Inspect the simulated bail alert, the new timeline entry and audit log. Link the two records and check the reciprocal associate and analytics graph.
4. Upload a small synthetic file. Web Crypto computes SHA-256 locally. Re-select the original file to verify. Each seeded exhibit represents a three-byte training file containing `abc` without a newline. File contents are never persisted.
5. Switch roles with the profile menu. Try the pending status request as SHO or the LOC / evidence decisions as SP / DCP. Sealed access and cross-posting requests require justification. Super Admin can open Night Owl with a reason. The system records approvals and rejects self-approval.
6. Use / in the registry to search. Escape dismisses dialogs. The inactivity warning appears after nine minutes and expires after ten.

The demo stores changes in localStorage for the current browser origin. A session uses sessionStorage. Close other tabs and clear site data for the demo origin to reseed. Changing host or port creates a separate dataset. A browser with network access is needed for map tiles. The street and dark views use OpenStreetMap with a local night filter for dark mode. Satellite uses Esri and terrain uses OpenTopoMap. Tile providers can observe viewport requests. Use an approved private tile service in a controlled deployment. The login illustration is schematic and unsuitable for boundary reference.

## Interactive tools

- Use **Ctrl+K** or **Cmd+K** to search pages, subject names, aliases, IDs, latest cities and FIR numbers. Arrow keys move through results, Enter opens a result and Escape closes search. On phones, tap the search icon.
- Use the bookmark on a recent subject or **Save subject** in a dossier. Saved IDs persist per demo officer in this browser. Only records the officer can currently open appear in the saved list and global search.
- Use **Alerts center** (`/alerts`) to filter all sighting hits, bail violations, ANPR matches, and dispatch logs by severity, type, or read state, acknowledge in bulk, simulate PCR dispatch, or export alerts CSV.
- Switch the dashboard between all and saved subjects. The period selector uses Indian calendar days for sightings, maps and city totals. Category and threat charts describe the current roster selection. The top counts and live inbox keep the full posting in view.
- Open **Review sightings** from the dashboard or **Sighting review** in the sidebar. The dashboard passes its saved-subject selection and date range to the review. Choose a source, then select an alias or a daily count to narrow the list. Use the arrows to page through earlier periods. Dates use IST.
- **Gaps ≥ 48 h** compares each report with the preceding report for that subject, including one outside the selected period or from another source. A gap says nothing about where the person was. **Confidence < 80%** uses the confidence recorded on the report. Both cutoffs are demo filters.
- Select a star to flag an observation for follow-up. **Flagged** shows entries in the current period and filters. Flags store only observation IDs for that demo officer in this browser. **Show on map** opens the exact waypoint in replay. The gap link opens the preceding waypoint. Going back restores your filters.
- Switch the overview between latest locations, routes and density. Click a chart mark for the underlying records or use **View records**. For up to five visible routes, **Open routes** carries the date range into the tactical map.
- Filter live alerts by read status, severity or dispatch. The pause button stops the current session’s simulated feed. Manually logged sightings still create alerts.
- In tactical replay, step between observations, scrub the route or use **Follow replay**. Distance and marker position between samples are interpolated. Playback runs at equal time per segment and does not reproduce elapsed real time. Waypoint popups navigate cleanly inside the app without reloading.
- In the **Subject registry** (`/criminals`), use interactive 2-row pill filter chips (`CATEGORY`, `THREAT`, `STATUS`) plus warrant/station selectors, search by alias, name, ID, FIR, vehicle plate or gang, and export visible rows as CSV. Multi-select dialogs use searchable checkbox lists optimized for both desktop and mobile touch.
- In any **Dossier** (`/criminals/:id`), export watermarked **PDF**, **CSV**, or **GeoJSON**, or print cleanly via the export menu. The local training dataset (`netra.demo.v4`) seeds 15 synthetic subjects across India (including 6 in Mumbai district), 8 FIRs, 6 geofences, and 6 officer roles.
- Interface animations stay enabled. Map replay starts on demand, and the simulated alert feed has its own pause control.

## Verification

```powershell
npm.cmd run build
npm.cmd test -- --watch=false
npm.cmd run e2e
```

The production SPA is emitted in `dist/criminal-intelligence-and-movement-tracking-system/browser`. The Playwright suite serves this build on loopback port 4319 and uses installed Chrome by default. Set `$env:PW_BROWSER='msedge'` to use Edge. It captures desktop 1366×900 and mobile 375×700 views in light and dark themes under `test-results`. Build before running the browser tests. jsPDF is dynamically loaded for text and AutoTable exports. Its optional HTML/SVG converters are excluded from bundling. Revisit those external dependencies before using jsPDF HTML or SVG rendering.

The [verification workflow](.github/workflows/verify.yml) defines the same build and tests for pull requests, pushes to `main` and manual runs. It installs Playwright Chromium and keeps browser failure screenshots for five days. To use that browser locally, run `npx playwright install chromium`, set `PW_BROWSER=chromium` and run the browser suite. In PowerShell use `$env:PW_BROWSER='chromium'`.

## Application layout

```mermaid
flowchart TD
  Browser[Browser] --> Routes[Angular routes and guards]
  Routes --> Pages[Dashboard, sightings, registry and cases]
  Pages --> Maps[Leaflet maps and ECharts views]
  Pages --> Forms[Reactive forms and dialogs]
  Forms --> Ops[Subject operations and approvals]
  Pages --> Store[Signal store]
  Ops --> Store
  Maps --> Store
  Maps -. Base map tiles .-> Tiles[External tile providers]
  Store --> Policy[Role, posting and assignment checks]
  Store --> Seed[Synthetic fixtures]
  Store --> Audit[Exercise audit log]
  Store --> Local[Local storage for records]
  Store --> Session[Session storage for sign-in]
```

[Project instructions](AGENTS.md) · [Original brief](INDIAN_POLICE_CRIMINAL_TRACKING_PROMPT.md) · [Plan and layout](PLAN.md) · [Domain contracts](src/app/core/models) · [API design](docs/openapi.yaml) · [Integration interfaces](src/app/core/integration.ts)

The mock store consolidates the state of the feature services. Authentication uses an RxJS observable and the simulated event feed uses a 22-second interval. Edits use synchronous browser transactions. The mock data, permissions and audit chain are inspectable and editable from developer tools. The chain uses a simulated checksum and only indicates internal consistency. It cannot prove authenticity, detect every truncation or provide immutable retention. Browser storage does not coordinate concurrent transactions. Masks reduce accidental exposure of common numeric and PAN-like strings. They cannot identify arbitrary personal data in free text. Use only the provided synthetic exercise data.

## Legal references in the exercise

The section labels illustrate the brief. They carry no determination of guilt, admissibility, lawful authority or compliance.

- The sample profile uses [BNS 2023 §303](https://www.indiacode.nic.in/bitstream/123456789/20062/1/a2023-45.pdf#page=86) for a theft reference. A legacy IPC field is available for reviewed historical mappings.
- [BNSS 2023 §192](https://bprd.mha.gov.in/uploads/pdf/Final_BNSS.pdf#page=146) informs the dated diary. The interface appends amendments and retains original entries. A real diary requires the prescribed particulars and review.
- [BSA 2023 §63](https://www.indiacode.nic.in/indiacode/bitstream/123456789/20063/1/aa202347.pdf#page=30) concerns electronic records. The certificate checkbox records an assertion only. A file digest does not validate a certificate.
- Review the [Digital Personal Data Protection Act 2023](https://www.indiacode.nic.in/indiacode/handle/123456789/22037?view_type=browse), applicable rules, authorization, retention, disclosure and exceptions with competent counsel before processing data. No statutory compliance is certified.

## Backend deployment boundary

1. Replace the synthetic store with authenticated server repositories. Keep role, assignment, clearance, classification, lawful purpose and jurisdiction enforcement on every server read, write, export and streaming subscription. The receiving service must derive officer identity from verified credentials. Never return the full training snapshot in production. The client guards only shape the interface.
2. Use a NestJS API with OIDC through Keycloak, MFA and hardware tokens. The example Angular interceptor attaches a request ID and a demo bearer value only to relative /api/ requests and handles HTTP 401. Replace this session flow before connecting any server. Use Redis for expiring revocations, rate limits and alert fan-out. Deliver scoped updates via SSE or WebSocket.
3. Persist normalized records, versioned postings, FIR links and approvals in PostgreSQL. Give PostGIS geography points and zone geometries GiST indexes and index subject and observation time together. Enforce valid geometry, coordinate reference system 4326, event-time ordering and retention. Recheck scope and pending state inside a single locked transaction before applying an independent decision, writing audit and committing its event.
4. Store evidence bytes separately in a WORM-enabled MinIO or S3-compatible bucket with AES-256 encryption and managed keys. Recompute SHA-256 on intake, track custody, legal holds and retention, require independent review and preserve a tombstone. Keep signed append-only audit records under a separate security principal with externally anchored checkpoints.
5. Implement the [adapter contracts](src/app/core/integration.ts) only under approved agreements. Map CCTNS FIR identifiers to internal case IDs and retain source, authority reference, request ID and query history. ICJS and eCourts provide reviewed case updates. Vahan/Sarathi and authorized-query audits require purpose-bound access. ERSS-112 dispatch requires a separate confirmation and delivery receipt. Validate authorized feed messages and deduplicate them on Kafka or RabbitMQ before recording an event. No integration credentials or working external connectors ship here.
6. Before any deployment, complete independent security, privacy, accessibility and legal reviews, offline and recovery testing, custody controls, a documented retention schedule and incident response exercises. Use TLS and a private tile service. Restrict outbound connectivity. Replace browser persistence entirely.
