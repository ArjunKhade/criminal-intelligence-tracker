# Working on NetraTrack

NetraTrack is an Angular 22 standalone application for a fictional training exercise.
Keep the training banner visible. Use synthetic records, badges and files in code, tests,
screenshots and examples. The demo has no operational police integrations.

## Find the relevant code

- Start with `README.md` for the exercise and `PLAN.md` for the implementation plan.
- `src/app/app.routes.ts` contains guarded, lazy routes. `src/app/shell.ts` supplies
  navigation and the list of pages for command search.
- `src/app/core/models/`, `policy.ts`, `store.ts` and `seed.ts` define the domain,
  permissions, browser state and fixtures. The numeric permission strings depend on
  the role order in `src/app/core/models/user.model.ts`.
- Look in `src/app/features/` for screens and `src/app/shared/` for reusable UI,
  Leaflet maps, ECharts views and dialogs. Keep shared styles in `src/styles.scss`.
- `docs/openapi.yaml` describes a proposed backend. The running demo uses browser storage.

## Implement changes

- Follow the existing standalone components, OnPush change detection, signals,
  typed models, reactive forms and SCSS. Use the existing Prettier configuration.
- Resolve records through the current officer's scoped store selectors. Recheck
  access when following links, reading saved IDs, exporting or changing data.
  Treat all browser state and route parameters as untrusted.
- Keep dates in the Indian calendar for day filters. Compare adjacent observations
  before applying source filters. Keep projected positions distinct from observations.
- Add new interface labels to `src/app/core/hindi.ts` and use the translation pipe
  or service. Preserve original IDs and submitted form values.
- Preserve local demo authentication, audit events and two-person approval rules.
  Do not introduce secrets, real records, live dispatches or external tracking feeds.

## Verify the work

Use Node.js 24.15.0 and npm. Install with `npm ci` on a fresh checkout. For local
development run `npm start` and visit `http://localhost:4200/login`. PowerShell can
use `npm.cmd` if script execution is restricted.

```sh
npm run build
npm test -- --watch=false
npm run e2e
```

Playwright serves the built app on 127.0.0.1:4319. Build again after source changes.
The default browser is installed Chrome. CI installs Playwright Chromium and uses
`PW_BROWSER=chromium`. See `playwright.config.ts` and `.github/workflows/verify.yml`.

- Add regression cases in `src/app/core/core.spec.ts` for policy, time and geometry
  changes. Cover altered user journeys in `e2e/workflows.spec.ts`.
- For UI work, inspect desktop and phone widths, both themes and both languages.
  Confirm that a less privileged role cannot open a hidden record through a direct URL.
- Report what ran, any failures, and remaining limitations. Keep builds, local session
  logs, private evidence packs and test artifacts out of Git. Review screenshots for
  sensitive content before adding them to `docs/screenshots/`.
