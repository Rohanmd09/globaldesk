# GlobalDesk MVP Plan

## Product direction

GlobalDesk is an immersive macro-financial intelligence surface built around a navigable 3D globe. The
MVP should validate the product in this order:

1. Spatial exploration feels faster and more intuitive than a table-based dashboard.
2. Core country metrics are understandable at a glance.
3. Comparison and alerting are immediately useful for analyst workflows.

## Recommended build phases

### Phase 1: Interactive prototype

- Stand up a Next.js application shell with a 3D globe scene.
- Add mocked country metrics, flow links, hover state, and multi-country selection.
- Build the brutalist dashboard language for panels, signals, and comparison views.

### Phase 2: Data integration

- Introduce adapter modules for World Bank, IMF, and market data providers.
- Normalize source payloads into a single country metrics shape.
- Cache responses and refresh every 5 to 15 minutes.

### Phase 3: Intelligence layer

- Add score calculators for strength, risk, and growth potential.
- Stream anomaly detection events and region-tagged news.
- Attach sentiment scoring to the signal feed.

### Phase 4: Historical playback

- Add a timeline slider and historical snapshots.
- Animate globe spikes and flow links across time periods.

### Phase 5: Production hardening

- Introduce authentication, saved workspaces, and role-aware dashboards.
- Optimize render budgets, lazy loading, and API protection.

## Suggested technical architecture

- `src/app`: App Router entrypoints and route layouts
- `src/components`: visualization and dashboard modules
- `src/data`: mocked fixtures and, later, server-side adapters
- `src/store`: client-side interaction state with Zustand
- `src/types`: shared financial and visualization models
- `docs`: product decisions, milestones, and data contracts

## Immediate next steps

1. Replace mock fixtures with real source adapters and server actions.
2. Add world geo boundaries so country selection maps to actual land polygons.
3. Add a time-series dataset and timeline playback controls.
4. Add automated tests around score calculations and store behavior.
