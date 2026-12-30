# NetraTrack

**Criminal Intelligence and Movement Tracking System** · Angular 22 · English and हिन्दी

[Launch the live demo](https://criminal-intelligence-tracker.vercel.app/login) · [Features](#features) · [Demo roles](#demo-roles) · [Run locally](#run-locally) · [Architecture](#application-layout) · [Tests](#verification)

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

## Features

A fresh [training dataset](src/app/core/seed.ts) contains **15 fictional subjects**, **90 sightings**, **8 First Information Reports (FIRs)**, **9 evidence records**, **6 geofences** and **3 pending requests**. The [officer you choose](#demo-roles) determines which records you can open and which actions you can take.

[Workspace](#workspace) · [Subjects](#subjects) · [Sightings](#sightings) · [Maps and analytics](#maps-and-analytics) · [Alerts and geofences](#alerts-and-geofences) · [Casework](#casework) · [Oversight](#oversight) · [Exports](#exports)

### Workspace

- **Officer login** (`/login`) offers six role portraits, a posting preview, automatic demo credentials and optional two-step verification with an on-screen code. A warning appears after nine idle minutes. The session ends after ten.
- **Dashboard** (`/dashboard`) shows the posting's subject, active warrant, critical threat and custody counts. The last card shows pending approvals or, for Beat Constables, bail violations. Select a card to open its related screen.
- **Movement overview** switches between latest locations, routes and a heatmap. Choose all or saved subjects and select Today, 7D, 14D or 30D. Open the underlying records from daily sightings, top cities, category and threat charts. Date filters affect sightings, cities and the map. Category and threat charts use the selected roster. Header counts and the alert inbox cover the entire posting.
- **Workspace search** finds permitted pages, aliases, names, IDs, last known cities and FIRs. Bookmarked subjects appear first. Use the search icon on mobile or press `Ctrl+K` / `Cmd+K`, navigate with the arrow keys and press `Enter` to open a result.
- **Display preferences** include responsive phone and desktop layouts, light and dark themes, English and हिन्दी, and an IST clock. Theme and language persist across reloads. Interface animations stay active. Route replay and the simulated alert feed have separate controls.

### Subjects

- **Subject registry** (`/criminals`) supports search by name, alias, ID, tag, vehicle plate, gang, city or FIR. Filter by category, threat, status, warrant and station. Press `/` to search. The desktop table supports sorting, pagination and saved column choices. Phones show cards.
- **Dossiers** (`/criminals/:id`) bring together identification marks, masked IDs, languages, vehicles, tags, legal sections, linked FIRs, warrants, the route and a sighting timeline. Register or edit a profile and add an initial sighting and case note. New profiles submitted by an investigating officer (IO) go to the approval queue.
- **Status & warrant** lets eligible officers update a status or warrant with a reason, request closure, or propose issuing or revoking a Lookout Circular (LOC).
- **Associates** can be registered subjects or external aliases. Record the relationship, notes and classification as suspected, probable or confirmed. Add a reciprocal link between records or remove a link.
- **Saved subjects** are personal to the current demo officer in this browser. Bookmark a subject on the dashboard or in a dossier. The registry, dashboard and sighting review show only saved records the officer can still open.

### Sightings

- **Log next sighting** records a time, city, coordinates, activity, confidence, source and optional vehicle plate. The form offers [12 fictional source labels](src/app/core/models/sighting.model.ts). CDR, IPDR and bank entries require a training authorization reference. Beat Constables can submit field reports only.
- **Sighting review** (`/sightings`) carries over the dashboard period and saved selection. Browse earlier periods, filter by source, then select an alias or a daily count in the grid. Calendar days use Indian Standard Time (IST).
- **Gaps ≥ 48 h** compares adjacent reports for one subject, even when the earlier report falls outside the selected period or source. **Confidence < 80%** filters by the value entered on the report.
- **Follow-up flags** are personal to each demo officer. Star an observation, filter by **Flagged**, then use **Show on map** or the previous sighting link to open the exact waypoint. Going back restores the review filters.

### Maps and analytics

- **Tactical map** (`/map`) lets you compare up to five routes. Beat Constables see one at a time. Show or hide individual routes, choose the active subject and filter by 24 hours, 7 days, 14 days, all dates or a custom range. Inspect distance, average speed, city count and elapsed days. The side panel shows the timeline and, where permitted, the case diary, network and evidence.
- **Map layers** include street, dark, satellite and terrain basemaps. Overlay numbered waypoints, routes, direction arrows, animated paths, clusters, a heatmap, geofences, intersections or an estimate. Open a waypoint for its report details and dossier link.
- **Route replay** supports stepping, scrubbing, stopping, following the marker and speeds of 1×, 2×, 5× and 10×. Fit the route or locate the latest report. Press `Space` to play or pause, `F` for full screen and `Esc` to exit.
- Use **Intersections** to find pairs of reports within a configurable distance and time window, initially 15 km and 8 hours. **Dwell** marks consecutive reports less than 2 km apart and more than 2 hours apart.
- **Intelligence** (`/analytics`) shows a draggable associate graph, threat levels by category, sightings by hour in IST, station workload and nearby report pairs with links to the map.

> **Reading the map**
>
> Replay interpolates between observations and gives each segment equal time. The four-hour estimate and its 40 km circle are illustrative. Gaps, dwell flags and nearby reports cannot establish a person's whereabouts between reports or prove a meeting.

### Alerts and geofences

- **Alerts center** (`/alerts`) collects simulated sightings, number-plate matches, associate contacts, zone breaches, bail violations and access alerts. Search by subject, message or station. Filter by type, severity, read state or dispatch status.
- **Alert actions** let you open the map or dossier, acknowledge individual alerts or mark all displayed alerts as read. Officers with sighting permissions can simulate a police control room dispatch.
- The **demo feed** generates an alert every 22 seconds while signed in with visible records. Pausing the feed leaves alerts from manually logged sightings enabled.
- The **Geofences** page (`/geofences`) supports drawing circles and polygons or entering coordinates. Choose a zone type, colour, risk note and subject assignments. View matching sighting counts, edit, arm, disarm or delete a zone, or request a toggle as SHO / PI. Bail restrictions require an assigned subject.

### Casework

- The **FIR & cases** page (`/cases`) supports registering and editing FIRs, linking subjects, assigning an investigating officer and recording legal sections, court and next hearing. Filter by FIR number, station, case status or hearing date.
- The **case diary** keeps dated entries, confidential notes, field notes, FIR references and supervisor remarks. An amendment links back to the original entry.
- **Evidence vault** records file metadata, seizure memo, locker, certificate status and a locally computed SHA-256 digest. Verify a file by selecting it again. Record custody transfers with the receiving badge, purpose and seal condition. The browser retains metadata and the digest only.

### Oversight

- The **Approvals** queue (`/approvals`) covers draft registrations, status overrides, dossier closure, LOC issuance or revocation, evidence deletion, temporary access and geofence changes. A different authorized officer must approve or reject each request with notes.
- **Restricted access** requires a reason. Super Admin and SP / DCP can open sealed dossiers within their posting with a logged justification. Approved access requests grant one hour of read access.
- **Audit log** (`/audit-log`) records sign-ins, dossier views, edits, decisions and exports. Search details, reasons or hashes and filter by officer, action, station, district and date range. The simulated checksum chain reports inconsistencies in local training entries.
- The **Officers** page (`/admin/users`) lists postings and account status. Super Admin can edit another officer's rank, unit, role, jurisdiction, assignments and active status, record a transfer reason and revoke a session.

### Exports

| Where | Available output | Eligible demo roles |
| --- | --- | --- |
| Dossier or tactical map | Watermarked PDF with profile, travel summary and sightings | All except Beat Constable |
| Dossier or tactical map | Sighting CSV or GeoJSON waypoints. GeoJSON includes a route line for two or more points. | Super Admin, SP / DCP, SHO / PI, IO / SI |
| Dossier | Print view | Super Admin, SP / DCP, SHO / PI, IO / SI |
| Subject registry and alerts center | Filtered roster or alerts CSV | Super Admin, SP / DCP, SHO / PI, IO / SI |
| Audit log | Filtered audit CSV with reasons and chain values | Super Admin, SP / DCP, Auditor |

Dossier and map exports also require access to the subject. Map exports use the selected date range. The dossier uses the full history. Exported values, original form entries, identifiers and map tiles retain their source language.

## Demo roles

Choose a role on the [login screen](https://criminal-intelligence-tracker.vercel.app/login) and select **Authenticate**. To compare two roles, log out from the profile menu and select another officer.

| Badge | Role | Default scope | Actions to try |
| --- | --- | --- | --- |
| SYN-101 | Super Admin | National, with a district filter | Manage postings, revoke sessions, request evidence deletion and inspect the audit log |
| SYN-102 | SP / DCP | Mumbai district | Review LOC and evidence decisions, manage geofences, open a sealed record with a reason |
| SYN-103 | SHO / PI | Station MH-SYN-A and assignments | Review drafts and status requests, add diary remarks, request a zone change |
| SYN-104 | IO / SI | Assigned dossiers | Submit a draft, log sightings, update a case diary, register evidence and request status changes |
| SYN-105 | Beat Constable | Assigned local records, excluding sealed and closed dossiers | View one route, submit a field sighting, write a note and add draft images or videos |
| SYN-106 | Auditor | Assigned dossiers and state-level audit records | Read the approval queue, review dossiers, export a PDF or audit CSV |

See [role permissions](src/app/core/policy.ts) and [record access checks](src/app/core/store.ts) for the full rules. Each digit in a permission string refers to the zero-based [role order](src/app/core/models/user.model.ts).

## Run locally

Use Node.js 24.15.0 and npm. Clone [the public repository](https://github.com/ArjunKhade/criminal-intelligence-tracker) and run these commands from the folder containing `package.json`. On macOS or Linux use `npm` in place of `npm.cmd`. No database, service keys or environment file are required.

```powershell
npm.cmd ci
npm.cmd start
```

Open [the local login screen](http://localhost:4200/login). Choose a [demo role](#demo-roles) and select **Authenticate**. If you enable two-step verification, use the training code shown on screen.

## Try the exercise

1. As **SP / DCP**, select **Blue Kite** and **Iron Fox** in the subject registry. Compare them on the tactical map. Open **Intersections** to inspect the paired Pune observations.
2. Select a timeline entry to open its waypoint. Press `Space` to start replay and compare the **Heatmap** and **Estimate** layers with the recorded points.
3. Log a sighting for Iron Fox near 17.38, 78.48. Inspect the simulated bail alert, the new timeline entry and audit log. Link the two records and check the reciprocal associate and analytics graph.
4. Upload a small synthetic file. Web Crypto computes SHA-256 locally. Re-select the original file to verify. Each seeded exhibit represents a three-byte training file containing `abc` without a newline. File contents are never persisted.
5. Log out from the profile menu and select another role. Try the pending status request as SHO or the LOC / evidence decisions as SP / DCP. Sealed access and cross-posting requests require justification. Super Admin can open Night Owl with a reason. The system records approvals and rejects self-approval.

The demo stores changes under `netra.demo.v4` in `localStorage` for the current browser origin. A session uses `sessionStorage`. Close other tabs and clear site data for the demo origin to reseed. Changing host or port creates a separate dataset.

A browser with network access is needed for map tiles. The street and dark views use OpenStreetMap with a local night filter for dark mode. Satellite uses Esri and terrain uses OpenTopoMap. Tile providers can observe viewport requests. Use an approved private tile service in a controlled deployment. The login illustration is schematic and unsuitable for boundary reference.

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
