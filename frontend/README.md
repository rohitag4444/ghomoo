# Ghoomo frontend

The frontend uses Next.js 16 App Router, React, TypeScript, and the existing
Ghoomo visual language. The landing page remains at `/`; platform routes are
implemented in the route group under `app/(platform)`.

## Routes

- `/` — existing landing page.
- `/explore` — destination listing with search, category, travel-style, budget,
  and sort controls.
- `/destinations/[slug]` — destination detail experience with gallery and
  local demo save state.

## Commands

```bash
npm ci
npm run dev
npm run build
npm run lint
```

The full lint command currently reports an existing error in the untouched
landing page. The new platform route scope and TypeScript check pass; see the
repository-level handoff docs for details.

See the repository root's [SETUP.md](../SETUP.md),
[FRONTEND_ARCHITECTURE.md](../FRONTEND_ARCHITECTURE.md), and
[API_CONTRACTS.md](../API_CONTRACTS.md) for integration guidance.
