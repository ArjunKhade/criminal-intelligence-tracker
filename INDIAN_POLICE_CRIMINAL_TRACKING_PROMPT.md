# Master Prompt: Indian Police Criminal Tracking & Intelligence Command System

```markdown
# ROLE & MISSION

You are a **Principal Full-Stack Architect, Geospatial Systems Engineer, Security & GovTech Designer** with deep expertise in Indian Law Enforcement workflows (State Police, Commissionerates, CID/STF, Cyber Cell, Anti-Narcotics Task Force, and CCTNS/ICJS ecosystems).

Build a complete, responsive, production-ready, role-based **Criminal Tracking & Geospatial Intelligence Command System** for the **Indian Police System** (suggested name: **ChakravyuhTrack** or **NetraTrack** — configurable in one central constants file; subtitle: *Indian Law Enforcement Criminal Intelligence & Movement Tracking System*).

The application must implement **every core capability** of a modern tactical target-tracking platform (dashboard analytics, criminal registry with desktop table & mobile cards, reactive CRUD dossier management, incremental sighting telemetry, gang/associate network graphs, full-featured Leaflet travel-history replay & multi-target convergence engine, geofence tripwires, case notes/diary, evidence vault, multi-format watermarked exports, live alerts, dark/light theming, session watchdog, and immutable audit trails) **deeply adapted to Indian Police hierarchy, jurisdiction scoping, legal statutes, terminology, and field usability**.

> **CRITICAL ETHICAL & DATA RULE**:
> - Use **100% fictional, synthetic data** (fictional names, FIR numbers, vehicle plates, phone references, addresses, and incidents). Never include real personal data.
> - Display a clear classification/disclaimer banner: `RESTRICTED // LAW ENFORCEMENT SENSITIVE — DEMONSTRATION WITH SYNTHETIC DATA ONLY`.
> - Enforce lawful policing guardrails: PII masking (Aadhaar/PAN/phone/informant identity), mandatory access-reason prompts for sealed/cross-jurisdiction dossiers, immutable audit logs, and Maker-Checker approvals for high-impact actions.

---

# 1. INDIAN POLICE ORGANIZATIONAL HIERARCHY & JURISDICTION SCOPING

Model **true ABAC + RBAC** (Role-Based Access Control combined with **Jurisdiction/Geography-Based Attribute Scoping**):

Hierarchy levels:
`National / Central Agency (All India)` → `State / UT HQ (Whole State)` → `Zone / Range` → `District / Commissionerate` → `Sub-Division / Circle` → `Police Station (Thana)` → `Specialized Cell (Cyber / STF / EOW / ANTF / GRP)`

Each Officer record must include:
- `pisNumber` / `badgeNumber` (e.g., `MH-POL-2018-04421`)
- `rank` (e.g., `DGP`, `ADGP`, `IGP`, `DIG`, `SSP`, `SP`, `CP`, `DCP`, `ASP`, `DSP`, `ACP`, `PI/SHO`, `SI`, `ASI`, `HC/PC`, `Cyber Analyst`, `Auditor`)
- `unit` (e.g., `Crime Branch`, `Cyber Crime Cell`, `Anti-Narcotics Task Force`, `STF`, `Local Police Station`)
- `jurisdiction`: `{ state, zone?, district?, subDivision?, policeStationCode?, policeStationName?, scopeLevel }`
- `clearanceLevel`: `'RESTRICTED' | 'CONFIDENTIAL' | 'SECRET' | 'TOP_SECRET'`

## 1.1 Role-Based Access Control (RBAC) Matrix

Implement the following **9 distinct roles** (with quick-fill demo buttons on the login screen for testing at least 5 primary tiers: Super Admin, SP/DCP, SHO/PI, IO/SI, Constable, and Auditor/Viewer):

| Capability / Action | `super_admin` (IT/State Admin) | `dgp_igp` (State HQ / Range) | `sp_cp_dcp` (District / Comm.) | `dsp_acp` (Sub-Division) | `sho_pi` (Police Station Head) | `io_si` (Investigating Officer) | `cyber_analyst` (Cyber/Intel Cell) | `constable_field` (Beat / Field Unit) | `auditor_viewer` (Oversight / Court Liaison) |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| Scope of Visible Subjects | All (metadata) | Entire State | District / Comm. | Sub-Division | Own Station (+ shared) | Assigned Cases (+ station) | Assigned / Cyber-tagged | Beat / Active Alerts | Read-only (assigned/approved) |
| Dashboard & KPIs | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | Beat summary | ✅ |
| View Criminal Dossier | ✅ (audit) | ✅ | ✅ | ✅ | ✅ | ✅ (assigned) | ✅ (intel) | Limited summary | Read-only |
| Cross-Jurisdiction Sealed Dossier | Break-glass | ✅ + reason | Request | Request | Request | Request | Request | ❌ | ❌ |
| Register New Criminal / History-Sheeter | ✅ | ✅ | ✅ | ✅ | ✅ | Request/Draft | ❌ | ❌ | ❌ |
| Edit Criminal Profile / MO / Identifiers | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ (assigned) | Tags/Intel | ❌ | ❌ |
| Log New Sighting / Location Update | ❌ (admin) | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ (CDR/IPDR) | ✅ (Field sighting) | ❌ |
| Link / Unlink Gang Associates | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| Change Operational Status | ✅ | ✅ | ✅ | ✅ | ✅ | Request / Limited | ❌ | ❌ | ❌ |
| Case Diary (BNSS §192) — Append Entry | ❌ | Review | Review | Review | Approve/Remark | ✅ (assigned) | Intel annex | Field note | Read-only |
| Evidence Vault — Upload (SHA-256) | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | Photo/Clip draft | ❌ |
| Evidence Vault — Delete / Purge | Maker-Checker (2-person) | Approve | Approve | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Issue / Revoke LOC or PO Proposal | Config | Approve | Recommend | Recommend | Propose | Propose | Support | ❌ | ❌ |
| Create / Edit / Armed Toggle Geofence | ✅ | ✅ | ✅ | ✅ (own circle) | View / Request | View | View | View | View |
| Delete Geofence | ✅ | ✅ | ✅ (own district) | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Multi-Target Map & Convergence Analysis | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | Active route only | Read-only |
| Export Watermarked PDF / CSV / GeoJSON | ✅ (logged) | ✅ (logged) | ✅ (logged) | ✅ (logged) | ✅ (logged) | ✅ (assigned) | ✅ (intel) | ❌ | Read-only PDF |
| Manage Officers, Postings & Transfers | ✅ | State review | District view | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| View & Export Immutable Audit Log | ✅ | ✅ (state) | ✅ (district) | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ (read-only) |
| Maker-Checker Approval Queue | Admin items | State items | District items | Circle items | Station items | View own requests | View own requests | ❌ | Read-only |

---

# 2. RECOMMENDED TECH STACK & ARCHITECTURE

## 2.1 Frontend (Core Deliverable — Build Fully Working SPA)
- **Framework**: Angular (19+ / 22+ latest) with **100% Standalone Components**, **Angular Signals** (`signal`, `computed`, `effect`), modern control flow (`@if`, `@for`, `@let`, `@switch`), `ChangeDetectionStrategy.OnPush`, and strict TypeScript (`strict: true`, `noImplicitAny: true`).
- **Forms**: Angular **Reactive Forms** (`FormGroup`, `FormControl`, `Validators`) for all dialogs, filters where appropriate, login, criminal registration/edit, sighting entry, associate linking, FIR linking, case diary entries, and approval actions.
- **UI Kit**: Angular Material (M3 theming) + CDK (`BreakpointObserver`, `SelectionModel`, Dialogs, Sidenav, Toolbar, Table, Sort, Paginator, Tabs, Slider, DateRangePicker, Chips, SlideToggle, SnackBar, Menu, Badge, Tooltip).
- **Geospatial Engine**: **Leaflet directly** (no heavy wrapper overhead) + `@types/leaflet`:
  - `leaflet-polylinedecorator` — directional travel arrows along transit routes
  - `leaflet.markercluster` — high-performance clustering for dense urban sightings
  - `leaflet.heat` — spatial density heatmaps of crime/sighting hotspots
  - `leaflet-draw` — interactive drafting of radial & polygon geofences / bail-restriction zones
  - `leaflet-ant-path` — animated SVG directional flux path
- **Charts & Graphs**: `ngx-echarts` + `echarts` (Donut, Threat Bar, Temporal Line/Area, Top Cities/Districts Horizontal Bar, Hour-of-Day Pattern, Force-Directed Gang/Syndicate Network Graph).
- **Exports**: `jspdf` + `jspdf-autotable` (forensic watermarked PDF dossiers), native `Blob` downloads for CSV & **RFC-7946 GeoJSON** FeatureCollections.
- **State Management**: Signal-based injectable services (`AuthService`, `CriminalService`, `CaseService`, `MapService`, `GeofenceService`, `AlertService`, `ApprovalService`, `AuditService`, `ExportService`, `ThemeService`, `I18nService`).
- **Testing**: Unit tests (`Vitest` or `Jasmine/Karma`) for geo math, geofence checks, RBAC/ABAC permissions, and formatting pipes; automated E2E verification script covering desktop (`1366×900`) and mobile (`375×700`) in both Light & Dark themes.
- **Service Abstraction**: Keep mock data behind RxJS `Observable` / simulated latency methods so swapping to a real REST/WebSocket API requires changing **only** the service implementations.

## 2.2 Production Backend Blueprint (Document clearly in README & OpenAPI/Contract comments)
Include architectural guidance + interceptor/service contracts for future production deployment:
- **API**: Spring Boot / NestJS / FastAPI + REST + WebSocket/SSE for live alerts & PCR dispatches.
- **Database**: PostgreSQL + **PostGIS** for server-side spatial indexing, polygon geofencing, and convergence queries.
- **Cache / Streaming**: Redis (live alerts fan-out, rate limiting, revoked JWT blacklist) + Kafka/RabbitMQ (ingestion of ANPR/FASTag/ERSS 112 feeds).
- **Evidence Storage**: S3-compatible / MinIO with **WORM (Write-Once-Read-Many)** retention lock, AES-256 encryption at rest, and SHA-256 integrity hashing.
- **Identity & Integration**: OIDC/Keycloak + TOTP/MFA + hardware-token support; integration adapter interfaces for **CCTNS**, **ICJS** (Inter-operable Criminal Justice System), **eCourts**, **Vahan/Sarathi**, **NATGRID-style authorized query logs**, and **ERSS-112**.
- **Important Security Rule**: RBAC + ABAC jurisdiction enforcement **must** execute server-side in production; client guards are UX-only.

---

# 3. DOMAIN MODELS (TYPESCRIPT INTERFACES)

Design strict, well-typed models inside `src/app/core/models/`:

1. **`user.model.ts`** — `PoliceRole`, `Jurisdiction`, `OfficerUser`, `AuthSession` (with `pisNumber`, `rank`, `unit`, `jurisdiction`, `clearanceLevel`, `mfaVerified`, `lastLogin`).
2. **`criminal.model.ts`** (equivalent to `Target`):
   - `id`: sequential tactical ID (`HS-MH-0001`, `TGT-001`, etc.)
   - `alias` (codename/street name, auto-uppercase), `fullName`, `fatherOrSpouseName?`, `photoUrl` (deterministic initials avatar fallback)
   - `classification`: `'History-Sheeter' | 'Proclaimed Offender' | 'Absconding Accused' | 'Habitual Offender' | 'Bail Jumper' | 'Gang Member' | 'Cyber Suspect' | 'NDPS Trafficker' | 'Terror Suspect' | 'Person of Interest'`
   - `category`: `'Terror / UAPA' | 'Organized Crime / Gang' | 'Fugitive / PO' | 'Smuggling / NDPS' | 'Cyber Crime' | 'Economic Offence' | 'Violent Crime' | 'Property Crime'`
   - `gangOrSyndicate`: string
   - `threatLevel`: `'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'`
   - `status`: `'Wanted / Active' | 'Under Surveillance' | 'Arrested / In Custody' | 'On Bail' | 'Absconding / Lost Contact' | 'Acquitted / Closed'`
   - `warrantStatus`: `'None' | 'Bailable Warrant' | 'NBW Active' | 'BNSS §84 Proclamation' | 'LOC Issued' | 'Red Corner Notice'`
   - `legalSections`: `{ code: 'BNS' | 'BNSS' | 'NDPS' | 'UAPA' | 'IT_ACT' | 'PMLA' | 'ARMS_ACT'; section: string; legacyIpc?: string; description: string }[]`
   - `linkedFirNumbers`: string[] (e.g., `MH-MUM-ANDH/2026/0142`)
   - `homeJurisdiction`: `Jurisdiction`
   - `isSealed`: boolean (triggers Break-Glass access reason + supervisor audit alert)
   - `identification`: `{ marks: string[]; languages: string[]; knownVehicles: string[]; maskedGovtId?: string; modusOperandi: string[] }` (NEVER store raw Aadhaar/PAN!)
   - `knownAssociates`: `AssociateLink[]` (`associateId`, `isExternal`, `alias`, `role`, `classification: 'CONFIRMED' | 'PROBABLE' | 'SUSPECTED'`, `notes?`, `addedBy`, `addedAt`, `bidirectional`)
   - `tags`: string[]
   - `history`: `SightingPoint[]`
   - `lastSeen`: ISO 8601
3. **`sighting.model.ts` (`SightingPoint`)**:
   - `id`, `lat`, `lng`, `city`, `district`, `state`, `policeStationCode?`, `timestamp` (ISO 8601)
   - `activity`, `vehiclePlate?` (Indian format e.g. `MH-12-AB-1234`)
   - `source`: `'CCTV / Smart City' | 'ANPR' | 'FASTag / Toll' | 'CDR / Tower Dump' | 'IPDR / Cyber' | 'Hotel / Lodge (Form C)' | 'Railway / PNR' | 'Airport / LOC' | 'Beat Constable' | 'Informant (Masked)' | 'Bank / UPI Trail' | 'ERSS 112'`
   - `legalRefNumber?` (e.g., authorized CDR request ref / warrant ref — required for sensitive sources!)
   - `confidence`: 0–100
   - `loggedByBadge`: string
4. **`case-fir.model.ts` (`CaseFir`)**: `firNumber`, `policeStation`, `district`, `state`, `registeredDate`, `sections`, `courtName`, `nextHearingDate`, `investigatingOfficerId`, `accusedIds[]`, `status` (`'Under Investigation' | 'Charge Sheet Filed' | 'Trial Ongoing' | 'Disposed'`), `summary`.
5. **`case-diary.model.ts` (`CaseDiaryEntry`)** — BNSS §192 style **append-only** entries (amendments link via `replacesEntryId` instead of silent overwrites): `entryNumber`, `subjectId`, `firNumber?`, `content`, `authorBadge`, `authorName`, `authorRank`, `isConfidential`, `supervisorRemarks?`, `tags[]`, `createdAt`.
6. **`evidence.model.ts`**: `id`, `subjectId`, `firNumber?`, `fileName`, `fileType` (`'IMAGE' | 'VIDEO' | 'DOCUMENT' | 'AUDIO' | 'CDR_LOG' | 'FORENSIC'`), `fileSize`, `mimeType`, `sha256Hash` (computed client-side using Web Crypto API for uploaded demo files!), `seizureMemoNo`, `malkhanaLockerId?`, `bsaSection63CertAttached`: boolean, `custodyChain`: `{ fromOfficer, toOfficer, timestamp, purpose, sealIntact }[]`, `description`, `uploadedBy`, `uploadedAt`, `tags[]`.
7. **`geofence.model.ts`**: `id`, `name`, `zoneType`: `'Exclusion / High Security' | 'Border Buffer' | 'Airport / Port Watch' | 'Bail Restriction' | 'Court / Witness Protection' | 'Police Station Boundary'`, `shape`: `'polygon' | 'circle'`, `coordinates?`, `center?`, `radius?`, `color`, `assignedSubjectIds?` (for bail conditions restricting a specific accused!), `jurisdiction`, `active`, `createdBy`, `createdAt`, `description`.
8. **`alert.model.ts`**: `id`, `subjectId`, `subjectAlias`, `type` (`'SIGHTING' | 'GEOFENCE_BREACH' | 'BAIL_VIOLATION' | 'LOC_HIT' | 'ANPR_MATCH' | 'ASSOCIATE_CONTACT' | 'WARRANT_UPDATE' | 'SEALED_ACCESS' | 'SYSTEM'`), `severity` (`'INFO' | 'WARNING' | 'CRITICAL'`), `message`, `location?`, `jurisdiction`, `timestamp`, `read`, `acknowledgedBy?`, `dispatchedToPcr?`.
9. **`approval-request.model.ts`** (Maker-Checker): `id`, `requestType` (`'DELETE_EVIDENCE' | 'ISSUE_LOC' | 'CLOSE_DOSSIER' | 'CROSS_STATE_ACCESS' | 'STATUS_OVERRIDE' | 'NEW_SUBJECT_APPROVAL'`), `subjectId?`, `requestedBy`, `approverRole`, `status`: `'PENDING' | 'APPROVED' | 'REJECTED'`, `justification`, `decisionNotes?`, `createdAt`, `decidedAt?`, `decidedBy?`.
10. **`audit.model.ts`**: Immutable append-only `AuditEntry` with `prevHash` & `entryHash` (simulated hash chain tamper-evidence!), `userId`, `pisNumber`, `username`, `role`, `stationCode`, `action` (`LOGIN`, `LOGOUT`, `MFA_VERIFY`, `DOSSIER_VIEW`, `SEALED_BREAK_GLASS`, `SUBJECT_CREATE`, `SUBJECT_UPDATE`, `LOCATION_ADD`, `ASSOCIATE_ADD`, `ASSOCIATE_REMOVE`, `STATUS_CHANGE`, `CASE_DIARY_ADD`, `EVIDENCE_UPLOAD`, `EVIDENCE_VERIFY`, `EVIDENCE_DELETE_REQ`, `EVIDENCE_DELETE_APPROVED`, `GEOFENCE_CREATE`, `GEOFENCE_EDIT`, `GEOFENCE_DELETE`, `APPROVAL_DECISION`, `EXPORT_PDF`, `EXPORT_CSV`, `EXPORT_GEOJSON`, `USER_ROLE_CHANGE`), `details`, `reason?`, `ipAddress`, `timestamp`.

---

# 4. COMPLETE SCREEN-BY-SCREEN FEATURE SPECIFICATION

Implement all routes with lazy loading, `authGuard`, `roleGuard`, and jurisdiction scoping:

### 4.1 `/login` — Classified Terminal Authentication
- Subtle animated security watermark overlay (`RESTRICTED // INDIAN POLICE INTELLIGENCE SYSTEM`).
- Theme toggle (Dark / Light) top-right.
- Reactive login form: **PIS / Badge ID**, **Password**, visibility toggle, error banner, optional simulated **2FA / OTP step**.
- **Quick Demo Access** section with role buttons (`Super Admin`, `SP / DCP`, `SHO / PI`, `IO / SI`, `Beat Constable`, `Auditor`) and a **clear instructional note directly below the Quick Demo Access heading**:
  > *"Select a demo role below (e.g., SP/DCP, SHO, IO, etc.), then click **AUTHENTICATE** to login."*
- Keyboard accessible, responsive on phones and tablets.

### 4.2 Application Shell (`ShellComponent`)
- Responsive collapsible left navigation drawer (`mat-sidenav`) with role-filtered menu items, officer rank/badge/jurisdiction badge in the footer.
- Top toolbar: hamburger button (properly centered icon on hover), active page title, **live IST clock** (`HH:mm:ss` + date, `Asia/Kolkata` timezone), classification pill, **language toggle stub** (`EN / हिं`), dark/light theme switcher, live **unread alerts bell** dropdown with quick action/clear, and officer profile menu (posting details, change demo jurisdiction filter for HQ roles, logout).
- **Inactivity Session Watchdog**: warning SnackBar at **9 minutes** with *"Stay Active"* reset; automatic logout at **10 minutes** with audit entry.

### 4.3 `/dashboard` — Role-Scoped Command Center
- **5 Animated KPI Stat Cards** (scoped to logged-in officer's jurisdiction):
  1. Total Tracked Subjects / History-Sheeters
  2. Wanted / Active Warrants (NBW & LOC)
  3. Critical Threat Tier (with red pulsing glow)
  4. Arrested / In Custody
  5. Pending Approvals / Active Bail Violations
- **4 Interactive ECharts Visualizations**:
  1. Donut: Subject Roster by Crime Category (`Organized Crime`, `Cyber Crime`, `NDPS`, `Terror/UAPA`, etc.)
  2. Bar: Threat Level Distribution (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`)
  3. Smooth Area Line: Sightings Frequency (Last 14 Days)
  4. Horizontal Bar: Operational Hotspots (Top Indian Cities / Districts)
- **Mini Clustered Overview Map** (Leaflet + MarkerCluster): Last-known coordinates of all visible subjects with quick jump popups.
- **Live Tactical Alerts Feed**: Auto-emits simulated realistic alerts (every 15–30s via RxJS interval), color-coded by severity, unread badge, mark-read / mark-all-read, click to jump to map or dossier.
- **Supervisor Pending Approvals Strip** (visible to `sho_pi`, `dsp_acp`, `sp_cp_dcp`, `dgp_igp`, `super_admin`).

### 4.4 `/criminals` — Criminal & History-Sheeter Registry
- **Desktop View**: Sortable, paginated `MatTable` with global search (`/` shortcut), **Column Visibility Toggle** persisted in `localStorage`, deterministic colored initials avatar, pulsing critical indicator dot, threat/status/warrant chips, FIR count, last-seen city & relative time (`timeAgo` pipe).
- **Two-Row Organized Filter Chips**:
  - Row 1: `CATEGORY:` + `THREAT:` pills
  - Row 2: `STATUS:` + `WARRANT:` pills + District/Police Station dropdown (for multi-station roles) + *"Clear Filters"* button.
- **Responsive Mobile Card View** (`<= 768px`):
  - Automatically replaces the table with clean vertical `criminal-card` items.
  - **Hide paginator on mobile** for seamless vertical scrolling.
  - **Compact Header Action Bar**: All row icon buttons sized tightly (`24px–26px` container, `15px–16px` icon, `0–1px` gap, touch-target overflow hidden) so **multi-word aliases and full names remain fully visible on a single line** (`white-space: nowrap; overflow: hidden; text-overflow: ellipsis`) on `360px–375px` screens.
- **Row / Card Action Buttons**:
  1. `Track on Map` (`map`)
  2. `Log Next Sighting` (`add_location_alt`)
  3. `Link Gang Associate` (`hub`)
  4. `Edit Dossier` (`edit`)
  5. `Open Full Dossier` (`badge`)
- **Batch Selection & Multi-Target Map Comparison**: Row checkboxes + header *"Compare on Tactical Map (N)"* button navigating to `/map?targetIds=ID1,ID2,...` (up to 5 subjects).
- **Register New Criminal Button**: Role-gated (`sho_pi` and above; `io_si` can save as Draft pending SHO approval).

### 4.5 Reactive Dialogs (Crucial Theme & Alignment Rules!)
1. **Register / Edit Criminal Dialog** (`CriminalFormDialogComponent`):
   - Dual Create/Edit mode, strict validators, sequential ID generation.
   - Sections: Primary Identification (Alias, Full Name, Father/Spouse Name, Category, Classification, Threat, Status, Warrant Status, Syndicate, Tags, Sealed Toggle), Legal References (FIR link, BNS/BNSS/NDPS/UAPA sections w/ optional legacy IPC mapping), Physical/MO Identifiers (Marks, Languages, Vehicle Plates, Masked Govt ID), Multi-Select Known Associates, Initial Sighting Telemetry (Create mode only: City, District, State, Lat/Lng bounds check, Source, Legal Ref if CDR/IPDR, Activity, Confidence 0–100%), Initial Case Note.
2. **Log Next Location / Sighting Dialog** (`LocationDialogComponent`):
   - Pre-fills previous state/district/coordinates as smart starting hints.
   - Validates Lat `[-90, 90]`, Lng `[-180, 180]`, Confidence `[0, 100]`, mandatory Source & Activity, conditional **Legal Authorization Reference** field when source is `CDR / Tower Dump`, `IPDR / Cyber`, or `Bank / UPI Trail`, optional Indian vehicle plate pattern validation.
   - Prepends sighting to `history`, updates `lastSeen`, refreshes map/timeline, dispatches alerts if crossing any armed geofence, and logs `LOCATION_ADD` audit entry.
3. **Known Associates & Gang Network Dialog** (`AssociateDialogComponent`):
   - Mode toggle: **Registered Criminal** (filtered dropdown showing alias, full name, ID, category, threat chip — excludes self & already linked) OR **External / Unidentified Entity** (custom codename/identifier e.g. `EXT-HAWALA-OP-04`).
   - Operational Role selector (`Kingpin / Handler`, `Lieutenant / Deputy`, `Financier / Hawala`, `Arms / Logistics Courier`, `Shooter / Enforcer`, `Cyber / Mule Account Operator`, `Safehouse Host / Fixer`, `Surety / Bail Guarantor`, `Family / Kin`, `Informant (Masked)`).
   - Link Classification (`CONFIRMED`, `PROBABLE`, `SUSPECTED`), Intelligence Brief, **Bi-directional link checkbox** (checked by default) automatically adding reciprocal edge.

### 4.6 `/criminals/:id` — Full Classified Criminal Dossier
- Break-Glass reason prompt modal if `isSealed === true` and user lacks automatic sealed access.
- Header bar: Back to Registry, Alias + ID + pulsing critical dot, Threat/Status/Warrant/Category chips, actions: `Log Next Location`, `Track on Map`, `Edit Dossier`, `Export PDF`.
- Responsive 2-column grid (collapses cleanly to 1 column on mobile/tablet):
  - **Left Column**: Identity & Legal Profile Card (linked FIR chips, BNS/BNSS/legacy IPC badges, MO tags, vehicle plates, masked IDs, marks, languages), Interactive Leaflet Mini-Map with color-coded corridor (latest sighting red, prior cyan, dashed route), Chronological Surveillance Timeline (source badges, legal ref pill, confidence pill, GPS, dwell warning, relative timestamp).
  - **Right Column**: Quick Operational Status & Warrant Controls (role-gated), **Known Associates & Network Card** (`+ Add` button, dynamic count, avatar + alias + name + threat pill, click to navigate to associate dossier, one-click unlink button `link_off`), **Case Diary (BNSS §192)** append-only log with inline reactive form & confidential toggle, **Evidence Summary** quick link.

### 4.7 `/map` — Flagship Tactical Map, Replay & Multi-Target Engine
- **Responsive Dual-Panel Layout**: Left panel (profile card, summary stats strip, date filters, tabbed dossier: Timeline / Case Diary / Network / Evidence); Right panel (full-height Leaflet map, tactical toolbar, layer panel, playback bar). On tablet/mobile, cleanly stacks with toggle button to expand dossier.
- **Map Features**:
  - **4 Base Layers**: `Street` (OpenStreetMap), `Dark` (CartoDB Dark Matter), `Satellite` (Esri World Imagery), `Terrain` (OpenTopoMap).
  - **Overlay Toggles**: Travel Route, Numbered Waypoints (`DivIcon`: Start=Green, End=Red, Last Known=Pulsing Radar), Directional Arrows (`leaflet-polylinedecorator`), Animated Ant-Path (`leaflet-ant-path`), Heatmap (`leaflet.heat`), Marker Clustering (`leaflet.markercluster`), Geofences / Bail Zones, Predicted Next Vector.
  - **Two-Way Synced Timeline**: Hovering timeline highlights marker; clicking flies map to coordinates & opens popup.
  - **Smooth Playback Scrubber**: Play/Pause/Stop (`Space` shortcut), Speed `1x / 2x / 5x / 10x`, `mat-slider` scrubber, smoothly interpolated moving beacon, live readout of city + timestamp.
  - **Date Filters**: Quick presets (`24h`, `7d`, `14d`, `All`) + custom `mat-date-range-picker` recalculating routes, KPIs, and timeline dynamically.
  - **Predictive Next Vector**: Bearing + average velocity extrapolation extending forward dashed vector with ±40 km translucent confidence buffer circle (clearly labeled *"ESTIMATED — NOT CONFIRMED SIGHTING"*).
  - **Stop & Dwell Detection**: Automatically flags waypoints where subject remained `> 2 hours` with amber dwell duration badge.
  - **Live Route Metrics**: Total km (Haversine formula), average speed (km/h), unique cities, operational span (days).
  - **Tools**: Fit to Route, Locate Last Seen, Fullscreen (`F` shortcut).
  - **Multi-Target Comparison Mode** (`?targetIds=ID1,ID2,...`): Render up to 5 subjects simultaneously with distinct high-contrast route colors, dynamic legend, individual visibility toggles, and **Spatial-Temporal Intersection Detection** (configurable proximity e.g. `10–15 km` and time window `6–8 hours`) placing amber meeting markers + **Intersections Dialog** listing distance delta, time delta, activities, and coordinates.
  - **Quick Export Menu**: PDF Dossier, CSV, GeoJSON directly from map toolbar.

### 4.8 `/analytics` — Intelligence & Convergence Analytics
- **Force-Directed Gang/Syndicate Network Graph** (ECharts) dynamically reflecting live `addAssociate` / `removeAssociate` links with node sizing by threat/degree and tooltips.
- **Threat Intensity by Crime Category** (stacked bar chart).
- **Operational Temporal Pattern** (Hour-of-Day sighting density chart).
- **Cross-Target Meeting Convergence Matrix** (desktop table + mobile cards) with click-to-inspect on map.
- **District / Police Station Workload Summary** (optional scoped chart for SP/DCP/DGP).

### 4.9 `/geofences` — Perimeter & Bail-Condition Zones
- Pre-configured Indian demo zones: e.g., `Mumbai Port Exclusion Zone (JNPT)`, `Delhi IGI Airport Watch Zone`, `Wagah Border Buffer Zone`, `Mangaluru Coastal Watch Polygon`, plus **subject-specific Bail Restriction Zone** (e.g., accused barred from entering a district).
- Interactive create/edit dialog (plus `leaflet-draw` drafting mode): shape (`circle` / `polygon`), color, zone type, risk note, linked subject IDs (for bail zones), armed toggle.
- Automated violation scanning using ray-casting (polygon) & Haversine radius check (circle), breach badge counters, alert dispatch, and mobile card view.

### 4.10 `/cases` — FIR & Case Linking Registry
- Manage FIR records (`PS/Year/Number`), court details, next hearing dates, assigned IO, BNS/BNSS/NDPS/UAPA sections (with optional legacy IPC reference), and linked accused subjects.
- Clicking any accused opens their dossier; filtering by Police Station, Status, or Hearing Date.

### 4.11 `/approvals` — Maker-Checker Governance Queue
- Lists pending high-sensitivity requests (`DELETE_EVIDENCE`, `ISSUE_LOC`, `CLOSE_DOSSIER`, `CROSS_STATE_ACCESS`, `STATUS_OVERRIDE`, `NEW_SUBJECT_APPROVAL`).
- Enforces **self-approval prevention** (`requestedBy !== approver`).
- Mandatory justification & decision notes; updates target/evidence/LOC state atomically and logs immutable audit record.

### 4.12 `/audit-log` — Tamper-Evident Security Trail
- Desktop table + mobile cards, filterable by action code, officer/PIS, station/district, date range, and free-text search.
- Shows simulated **hash chain integrity status** (`Chain Verified` badge comparing `prevHash` links).
- Export filtered audit register to CSV (role-restricted to `super_admin`, `dgp_igp`, `sp_cp_dcp`, `auditor_viewer`).

### 4.13 `/admin/users` — Officer Posting, Role & Transfer Management
- Manage officer ranks, jurisdiction postings, active/suspended flags, role assignments, and simulated forced-session revocation (`super_admin` and state HQ review).

### 4.14 Evidence Vault (Integrated in Dossier & Map)
- Upload simulated files (computing real **SHA-256 hash** via `crypto.subtle.digest` in the browser!).
- Displays seizure memo #, Malkhana locker ID, file size, MIME type, uploader badge, timestamp, and **BSA §63 electronic record certificate** toggle/indicator.
- Interactive **Chain of Custody timeline** allowing authorized custody handoff logging.
- Deletion requires **Maker-Checker approval** (never direct instant delete).

### 4.15 Multi-Format Watermarked Exports (`ExportService`)
- **PDF Dossier** (`jsPDF` + `jspdf-autotable`): Header with Indian Police emblem placeholder, classification banner, subject profile, legal/FIR table, route statistics, sighting register, **diagonal per-officer forensic watermark** (`PIS | NAME | ROLE | TIMESTAMP`), footer page numbers.
- **CSV Log**: Chronological sighting telemetry, UTF-8 safe escaping.
- **GeoJSON (RFC-7946)**: `FeatureCollection` containing `LineString` transit corridor + `Point` sightings for QGIS/ArcGIS interoperability.
- **Print Stylesheet**: Clean `@media print` dossier rules.

---

# 5. UI / UX DESIGN SYSTEM & MANDATORY QUALITY SAFEGUARDS

1. **Dual Theme System** (`localStorage` + `prefers-color-scheme` fallback):
   - **Tactical Dark Mode** (Command Center / night shift): Deep navy `#0b1120` / `#0f172a`, card `#1e293b`, cyan/sky accents `#38bdf8`, high-contrast `#f8fafc` text.
   - **Daylight Light Mode** (Outdoor field sun readability): Crisp slate `#f1f5f9` / `#ffffff`, navy authority `#0b1f3a`, deep blue `#0284c7`, khaki-gold subtle badge accent `#b45309` / `#c9a227`, crisp `#0f172a` text.
2. **CRITICAL — Dialog & Form Field Contrast Safeguard**:
   - **NEVER** hardcode dark background colors inside dialog components while inheriting light MDC text/labels. Use semantic CSS custom properties (`var(--bg-surface)`, `var(--bg-app)`, `var(--text-primary)`, `var(--text-secondary)`, `var(--border-color)`) with explicit `body.theme-light` and `body.theme-dark` styles targeting `.mat-mdc-dialog-surface`, `.mat-mdc-select-panel`, `.mat-mdc-floating-label`, input text (`-webkit-text-fill-color`), placeholders, and notched outlines.
3. **CRITICAL — Material Button Icon + Text Alignment**:
   - Inside every `mat-button` / `mat-flat-button` / `mat-stroked-button`, wrap icon + label inside `<span class="btn-content-wrap">` styled with `display: inline-flex; align-items: center; justify-content: center; gap: 8px;` to avoid baseline mismatch and Angular template projection warnings (`NG8011`).
4. **CRITICAL — Mobile Card Action Spacing & Name Visibility**:
   - On `@media (max-width: 768px)` and `<= 380px`, override Angular Material default `40px/48px` icon button sizes down to `24px–26px` (`--mat-icon-button-state-layer-size`, `--mat-icon-button-icon-padding: 0px`, hide `.mat-mdc-button-touch-target`, icon `15px–16px`, gap `0–1px`) so 5 row action icons never squeeze or wrap multi-word criminal aliases/names.
5. **Accessibility, Shortcuts & i18n**:
   - WCAG 2.1 AA contrast, semantic HTML, ARIA labels, visible focus rings.
   - Keyboard shortcuts: `/` focus search, `Space` play/pause map replay, `F` fullscreen map, `Esc` close dialog.
   - Centralize UI strings and constants (`APP_CONSTANTS`) ready for `en-IN` and `hi-IN` (and regional languages like Marathi/Tamil/Telugu/Kannada/Bengali).

---

# 6. MOCK DATA REQUIREMENTS (100% FICTIONAL)

Seed rich, realistic **Indian** synthetic data:
- **10–12 fictional criminals/subjects** across multiple states (Maharashtra, Delhi NCR, Uttar Pradesh, Karnataka, Tamil Nadu, West Bengal, Gujarat, Rajasthan, Punjab, Telangana) with multi-city Indian transit corridors (e.g., `Mumbai → Lonavala → Pune → Kolhapur → Panaji`, `Delhi → Agra → Gwalior → Nagpur → Hyderabad`, `Chennai → Bengaluru → Mangaluru → Kochi`, `Kolkata → Patna → Varanasi → Lucknow`), realistic Indian vehicle plates (`MH-04-XX-1234`), varied data sources, dwell stops (`>2h`), geofence breaches, and **at least 2 intentional cross-target meeting convergences** (within 10–15 km & 6–8 hours) so Intersection Analysis works immediately out of the box!
- **6–8 demo officers** spanning every jurisdiction level so the reviewer can test ABAC filtering (e.g., a Maharashtra SHO only sees Mumbai station records; a DGP sees all state records; a Super Admin sees everything).
- **5–6 FIRs**, **4–6 geofences** (including 1 active bail-restriction zone), **10+ BNSS case diary entries**, **6+ evidence records with custody chains**, **3 pending Maker-Checker approval requests**, **8+ initial alerts**, and **15+ hash-chained audit entries**.

---

# 7. DELIVERABLES & PHASED EXECUTION PLAN

Build step-by-step and verify at the end of every phase:

1. **Phase 1 — Foundation**: Project scaffold, strict TypeScript models, `APP_CONSTANTS`, `geo.utils.ts` (+ unit tests), mock datasets, signal services, `AuthService` (RBAC + ABAC jurisdiction helpers), `authGuard`, `roleGuard`, HTTP interceptors (`X-Request-ID`, `Bearer` token, `401` handling), global Dark/Light theme system.
2. **Phase 2 — Shell & Command Center**: Login screen (with demo role buttons + instructional note below Quick Demo Access), responsive Shell (live IST clock, alerts menu, role/jurisdiction badge, session watchdog), Dashboard (5 KPI cards, 4 ECharts, mini clustered map, live alerts stream).
3. **Phase 3 — Registry, CRUD, Sightings, Associates & Dossier**: `/criminals` (MatTable + mobile compact cards + 2-row filters + batch compare), `CriminalFormDialog`, `LocationDialog`, `AssociateDialog`, `/criminals/:id` full dossier with mini-map, timeline, BNSS Case Diary, and Evidence Vault (real Web Crypto SHA-256 hashing).
4. **Phase 4 — Flagship Map Engine & Geofences**: `/map` (4 base layers, route/arrows/ant-path/heatmap/clusters, predictive vector, dwell detection, playback scrubber, multi-target compare `?targetIds=`, intersection dialog), `/geofences` (draw/CRUD/bail restrictions/breach checks + unit tests).
5. **Phase 5 — Governance, Analytics, Cases & Exports**: `/analytics` (force-directed gang graph + convergence matrix), `/cases` (FIR linking), `/approvals` (Maker-Checker queue), `/audit-log` (hash-chain verification + CSV), `/admin/users`, watermarked PDF/CSV/GeoJSON exports.
6. **Phase 6 — Verification & Documentation**:
   - Clean production build (`npx ng build` — 0 errors, 0 warnings).
   - Unit tests passing (`geo.utils`, `geofence.service`, RBAC/ABAC helper tests).
   - Visual verification on **Desktop (`1366×900`)** and **Mobile (`375×700`)** in **both Light & Dark modes**: login page note, dashboard, criminal card single-line names + compact icons, dialogs contrast & button alignment, associate linking, location update, multi-target compare on map, and PDF export.
   - Complete `README.md` with architecture diagram, RBAC matrix, Indian legal mapping note (BNS/BNSS/BSA), setup instructions, demo credentials table, and backend/CCTNS swap guide.

## Acceptance Criteria Checklist
- [ ] Zero TypeScript errors, zero Angular template warnings (`NG8011`/`NG8113`), clean production build.
- [ ] Every protected route checks authentication, role hierarchy, **and** jurisdiction scoping.
- [ ] High-contrast readable forms/dialogs/dropdowns in both Dark and Light themes.
- [ ] All Material button icons & labels vertically aligned with proper spacing.
- [ ] Mobile criminal cards keep aliases & full names legible on one line with compact action buttons and hidden paginator.
- [ ] Adding a sighting updates timeline, `lastSeen`, mini-map, tactical map, geofence breach checks, and audit trail immediately.
- [ ] Linking/unlinking an associate updates both dossiers (when bi-directional), analytics force-directed graph, map network tab, and audit trail immediately.
- [ ] Selecting multiple subjects and clicking "Compare on Tactical Map" renders all routes simultaneously and detects meeting convergences.
- [ ] Sensitive actions (delete evidence, sealed dossier, LOC request) trigger audit logging and Maker-Checker approval / access-reason modal.
- [ ] Exports produce watermarked PDF, escaped CSV, and valid RFC-7946 GeoJSON.
- [ ] Strictly synthetic fictional data with no raw Aadhaar/PAN or real personal information anywhere.

Start by generating the complete project plan and folder layout, confirm all TypeScript models and the RBAC/ABAC permission utility first, and then implement each phase systematically with full working code (no placeholders or `// TODO` stubs).
```

---

## Quick Usage Tips

- **For an AI Coding Agent (Cursor / Antigravity / Claude Code / Windsurf)**: Save/attach this file and say: *"Implement Phase 1 and Phase 2 first following `INDIAN_POLICE_CRIMINAL_TRACKING_PROMPT.md`, then verify the build before continuing."*
- **For a Single-Shot Spec / Backend Design Review**: Ask the LLM to first generate the **PostgreSQL + PostGIS schema and OpenAPI spec** derived from Section 3 & Section 2.2 before scaffolding the Angular frontend.
- **For Customizing to a Specific State Police** (e.g., Maharashtra Police, Delhi Police, UP Police, Karnataka Police): Replace the mock state/district/police-station codes and add that state's regional language pack (`mr-IN`, `hi-IN`, `kn-IN`, `ta-IN`, etc.) inside `i18n`.
