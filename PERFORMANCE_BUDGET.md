# ORBITAL BLOOM Performance Budget

The target tables are release gates for a full performance sign-off. The current snapshot below records the build facts already verified; frame-rate, heap, GPU, adaptive-quality, cancellation, and context-recovery targets still require the stated manual protocol and are not implied by bundle size alone. Measurements use a production build, cold cache for transfer checks, warm cache for repeat-navigation checks, and no browser extensions.

## Target devices

| Class | Reference conditions | Goal |
| --- | --- | --- |
| Desktop High | recent discrete/integrated GPU, 1440 × 900, DPR ≤ 2 | stable 60 FPS during Overview and Follow |
| Desktop Auto | typical 4-core laptop, 1920 × 1080 | ≥ 45 FPS p95, quality may step down |
| Tablet/low-power | 1024 × 768, DPR capped | stable 30 FPS |
| Mobile portrait | 390 × 844, mid-range device | stable 30 FPS in Low/Auto |
| Fallback | no WebGL2, context loss, or scene error | responsive DOM at 60 Hz; no blank scene |

“Stable” means the rolling p95 frame time remains within the target for a 30-second representative interaction after loading, excluding one explicit mode-loading transition.

## Transfer and loading budgets

All figures are compressed transfer unless stated otherwise.

| Resource | Budget | Enforcement |
| --- | ---: | --- |
| Initial HTML + critical CSS + interactive shell | ≤ 350 KiB | build report and Network cold load |
| Initial JS before conscious scene entry | ≤ 1.5 MiB | renderer must be dynamically loaded |
| Critical first-experience assets | ≤ 5 MiB total | intro/fallback, minimum Earth textures, fonts, seed catalogue |
| Any single texture | ≤ 2 MiB compressed | resize/compress or quality-tier it |
| Frozen catalogue + derived event seed | ≤ 300 KiB | compact JSON/TS/binary; no redundant fields |
| Lazy High-quality asset tier | ≤ 8 MiB additional | only after entry/High selection |
| Coverage/worker chunk | ≤ 350 KiB | split from intro shell |
| Total automatic cold-load before heavy modes | ≤ 8 MiB | no hidden preload of optional tiers |

The app must not preload tens of megabytes before `Enter orbit`. Fonts, textures, catalogue, workers, and modules are same-origin. Vite-hashed `/assets/*` files use immutable caching; HTML revalidates.

Loading UI names stages:

1. Interface
2. Frozen catalogue
3. Earth textures
4. Orbit geometry
5. Scene ready

After 2 seconds, show stage text; after 8 seconds, offer `Continue simplified`; after a local asset error, offer `Retry` and `Use fallback`.

## Frame budgets

| Quality | Target frame time | Effective DPR | Orbit samples | Labels | Effects |
| --- | ---: | ---: | ---: | ---: | --- |
| Low | ≤ 33.3 ms p95 | 1.0–1.25 | selected full, others sparse | ≤ 8 | no blur/cloud layer, simplified atmosphere |
| Auto | ≤ 22 ms p95 where possible | 1.0–1.6 | adaptive | ≤ 14 | adaptive clouds/atmosphere |
| High | ≤ 16.7 ms median, ≤ 22 ms p95 | max 2.0 | full bounded set | ≤ 24 | local restrained effects |

Auto quality samples a rolling frame-time window. It steps down only after sustained pressure and steps up slowly to avoid oscillation. User-selected Low/High is respected, but catastrophic memory/context conditions may still force fallback with explanation.

Current implementation note: the visible `Auto / Low / High` control changes DPR and antialiasing only (`Low = 1`, `Auto ≤ 1.65` desktop / `1.25` narrow, `High ≤ 2`). Adaptive label density, track resolution, texture tiers, atmosphere simplification, and automatic quality stepping in the table above are targets, not implemented behaviours in this snapshot.

## GPU and scene budgets

Representative Overview/Follow scene:

- draw calls: ≤ 120 High, ≤ 70 Low;
- rendered triangles: ≤ 450,000 High, ≤ 180,000 Low;
- dynamic point/line vertices: ≤ 250,000 High, ≤ 90,000 Low;
- unique live materials: ≤ 32;
- full-resolution globe instances: exactly one;
- WebGL canvases rendering Earth: exactly one;
- GPU texture estimate: ≤ 96 MiB High, ≤ 48 MiB Low;
- total JS heap after 10 minutes: target ≤ 220 MiB desktop, ≤ 140 MiB Low/mobile;
- no monotonic heap growth across five mode enter/exit cycles;
- no more than one active propagation job and one coverage job.

All 36 satellite markers use instancing or batched geometry. Orbit/ground-track geometry uses `BufferGeometry` and typed arrays. Repeated materials and geometries are shared and disposed only by their owner.

## CPU and update budgets

- The render loop reads interpolated buffers; it does not set React state per frame.
- Opportunity and coverage calculations normally run through the module worker; the same handler is available as a main-thread fallback when the Worker API is unavailable. Cooperative cancellation and request-progress reporting remain future targets; current React consumers ignore stale responses by query key/effect cleanup.
- DOM telemetry updates at ≤ 4 Hz; UTC text at ≤ 4 Hz; position rendering may remain per-frame.
- Label projection/collision runs at ≤ 10 Hz and only for bounded candidates.
- Pointer hover picking is throttled to one animation frame and must not allocate per candidate.
- Off-nadir preview is lightweight; full opportunity recomputation is debounced until commit.
- AOI opportunities and range-aware coverage remain bounded by sample limits, but the current synchronous worker handler does not yield between internal batches and is not cooperatively cancellable.
- Coverage result buffers are reused; switching compare tabs does not clone the entire grid.
- Event lists are virtualized or capped when they exceed 200 rows.

## Timeline and orbital sampling

Sampling adapts to visible time range and quality:

| Range | Suggested event/track step | Maximum samples per selected track |
| --- | ---: | ---: |
| 6 h | 15–30 s | 1,440 |
| 24 h | 30–60 s | 2,880 |
| 3 d | 2–5 min | 2,160 |
| 7 d | 5–10 min | 2,016 |

These are display/screening steps, not promises of physical accuracy. The current opportunity generator extends coarse samples by half a step and does not perform boundary bisection.

## Lifecycle requirements

- Stop `requestAnimationFrame` work when `document.visibilityState !== "visible"`.
- Pause nonessential scene work when the canvas is outside the viewport.
- Cancel workers, timers, and pending exports on unmount/reset.
- Revoke object URLs after downloads.
- Dispose replaced textures, geometries, materials, render targets, controls, and event listeners.
- Reuse arrays and scratch vectors in hot paths.
- Frustum-cull geometry where correct; explicitly bound always-visible screen-space anchors.
- Recover once from `webglcontextlost`; if restoration fails, release GPU state and activate the static fallback.

Current exception: scene animation does pause while the document is hidden, but a live-canvas WebGL context loss activates the static fallback after a 250 ms detached-canvas guard; recovery/retry is not implemented.

## Performance panel

`P` currently toggles a compact panel with measured rolling FPS, derived milliseconds/frame, renderer/static status, DPR, and labelled approximate fixed readouts for draw calls, triangles, and texture memory. It does not currently collect p95 frame time, viewport, lines/points, label/sample counts, worker state, heap, or context-loss count.

The full release-target panel should report:

- rolling FPS and p95 frame time;
- renderer and WebGL capability;
- selected/effective quality;
- DPR and viewport;
- draw calls;
- triangles, lines, and points;
- active labels and orbit samples;
- approximate loaded texture/asset bytes;
- worker/coverage job state;
- context-loss count.

Memory must be labelled `Estimate` unless sourced from a supported browser metric. The panel is off by default and does not persist.

Quality controls are `Auto / Low / High`. `Copy diagnostics` is a future target and is not present in this snapshot.

## Slow connection and offline behaviour

- The scene does not call a runtime API or tile server.
- Cached hashed assets are reusable for one year; a new HTML deployment references new hashes.
- The current build has no separate High texture tier or `saveData` branch; all three Earth textures load together after entry.
- A renderer or texture-load exception is handled by the scene boundary and activates the static fallback rather than a partially textured globe.
- Failure of the primary renderer chunk activates the local static fallback and data-table path.
- Service workers are optional and should not be introduced without an explicit version/update strategy.

## Accessibility-related performance

- Keyboard focus and DOM controls must respond within 100 ms under expected load.
- Live-region updates are semantic and throttled; simulation ticks are never announced.
- Reduced motion skips camera tween allocation and animated panel transitions.
- Browser zoom to 200% must not create a second heavy renderer or duplicate scene.
- The fallback keeps the catalogue and key state readable without GPU work.

## Release measurement protocol

1. Run `npm run build` and record Vite chunk sizes.
2. Serve `dist/` with `npm run preview`.
3. Test cold load at 1440 × 900 with cache disabled; confirm no non-local runtime requests.
4. Measure 30 seconds each: Overview, Follow, AOI footprint adjustment, Sunlight scrub, Coverage accumulation.
5. Repeat at 390 × 844 in Low/Auto and at 1024 × 768.
6. Loop Overview → Follow → Coverage → Overview five times; compare heap and renderer resource counts.
7. Hide the tab for 15 seconds and confirm frame/worker work pauses.
8. Simulate WebGL context loss and verify fallback after the 250 ms live-canvas guard; record recovery as an unmet future gate.
9. Test slow network and failed optional texture.
10. Record exceptions next to the release artifact; do not silently raise the budget.

Useful manual checks:

```bash
npm run build
du -sh dist
find dist -type f -maxdepth 3 -print
```

Compressed transfer must be checked with the deployed/precompressed server response, not `du` alone.

## Current production-build snapshot

Measured 2026-07-28 with `npm run build` (Vite 8.1.5):

| Output | Raw | Gzip |
| --- | ---: | ---: |
| `index.html` | 0.73 KiB | 0.44 KiB |
| entry JavaScript / interactive shell | 415.22 KiB | 135.13 KiB |
| main CSS | 47.26 KiB | 9.55 KiB |
| lazy EarthStage / renderer module | 945.90 KiB | 253.82 KiB |
| orbit module worker | 40.64 KiB | not recorded |
| secondary emitted worker helper | 2.55 KiB | not recorded |

Automated unit verification at this snapshot: 10 files, 35 tests passed.

The conscious-entry loading exception is resolved. `EarthStage` remains a dynamic import, and the generated `dist/index.html` contains no renderer `modulepreload`; the renderer, its scene dependencies, and Earth textures begin loading after `Enter orbit`. Opportunity and coverage work is emitted as module-worker code. The production build uses the JavaScript-only `satellite.js` 6.0.1 path and emits no optional WASM/pthread asset. Transfer budgets pass for the measured files; runtime frame/GPU/memory gates are not certified by this snapshot.
