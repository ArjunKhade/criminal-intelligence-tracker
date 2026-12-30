# Criminal Intelligence and Movement Tracking System implementation plan

The deliverable is a synthetic Angular SPA. The deployment boundary and API design are documented separately. Every screen reads scoped records and uses the same action policy.

|Phase|Directory and work|Verification|
|---|---|---|
|1|src/app/core/models, core/policy.ts, core/geo.utils.ts, core/seed.ts, core/store.ts. Define contracts, role and geography checks, synthetic fixtures, audit and session lifecycle.|Strict compilation, policy and distance tests|
|2|src/app/shell, features/login, features/dashboard and shared elements. Authentication, navigation, charts, alerts and overview.|Production build and login smoke test|
|3|features/registry, features/dossier, shared/dialog, shared/records. Registration, editing, relationships, diary, telemetry and evidence.|Check persistence, validators and mobile controls|
|4|features/map, features/geofences and shared/map-view. Routes, replay, intersections, zone drawing and breach detection.|Geometry tests and map interaction|
|5|features/analytics, features/governance, core/export. FIRs, officers, approvals, logs, charts and downloads.|Check authorization, approval effects, audit integrity and file types|
|6|e2e, README and docs. Integration contracts and operating instructions.|Build, unit tests, desktop and mobile browser runs in both themes|
