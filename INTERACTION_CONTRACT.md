# ORBITAL BLOOM Interaction Contract

This document defines observable behaviour. If visual treatment and this contract disagree, accessibility, user control, deterministic time, and honest synthetic-data labelling take priority.

## Global state model

The application has one route, `/`, and one scene. Panels and full-screen modes do not create product sub-pages.

Core state is divided so the render loop does not cause React renders every frame:

- **Simulation:** UTC epoch, play state, speed, visible time range.
- **Selection:** selected satellite, constellation, sensor, AOI, event.
- **Scene mode:** Overview, AOI, Sunlight, Coverage, Choreography.
- **Camera:** canonical camera state, follow distance, active transition, user-control status.
- **Layers:** clouds, stars, orbit labels, graticule, ground track, footprints.
- **Filters:** sensor types, minimum sun elevation, maximum synthetic cloud, minimum overlap.
- **Rendering:** renderer status, quality mode, effective DPR, fallback/context-loss state.
- **Interface:** intro, inspector/sheet, utility panel, idle chrome, announcements.

High-frequency positions, track buffers, and tween progress stay in worker/Three state or typed arrays. Zustand exposes stable snapshots and deliberate user actions; it is not updated at frame rate.

## Event priority

When events conflict, apply this order:

1. safety/accessibility (`prefers-reduced-motion`, context loss, visibility pause);
2. direct user input;
3. explicit reset/exit;
4. camera follow;
5. choreography;
6. idle motion or cosmetic transitions.

A pointer drag, touch gesture, keyboard camera action, AOI drawing gesture, or wheel/pinch immediately cancels the current camera tween. It does not change simulation time or selected object unless that action explicitly does so.

## Entry and intro

Initial state:

- time is paused at the deterministic seed epoch until entry;
- one satellite and orbit are visible;
- the frozen/synthetic disclaimer is visible;
- `Enter orbit` is the primary action;
- the two secondary `Explore` actions enter the same scene state.

Activating `Enter orbit`:

1. switches from the authored static intro to the instrument shell;
2. requests the lazy renderer and Earth textures;
3. reveals UTC, scene controls, orbit geometry, and the timeline;
4. ends in Orbital Proscenium with time playing at `60×`.

With reduced motion, the intro fade and camera damping commit immediately; simulation still plays after entry because it is a core data operation. Re-entry is not persisted automatically, although a valid share-state query enters the instrument directly.

## Scene modes

### Overview

Default exploration. Globe orbit/zoom, selection, layers, time, follow, inspector, and exports are available. Exiting another mode returns here without silently deleting AOI or selection.

### AOI

Entering AOI mode opens geometry controls and reveals opportunity bands. Existing AOI remains selected until replaced or cleared. Camera follow pauses while drawing but the selected satellite is retained.

### Sunlight

Emphasizes terminator, twilight, subsolar/sublunar points, satellite eclipse state, and AOI solar incidence. Optical status is labelled `Feasible`, `Low light`, or `Darkness`; SAR is not presented as illumination-limited. Synthetic cloud is a separate, explicitly labelled factor.

### Coverage

Requires constellation A, constellation B, and a timeline range. The current scene requests both accumulations from a module worker and renders sampled observation counts. Compare uses A, B, and signed Difference in the same scene. There is no revisit-interval display, progress UI, or cooperative cancellation control in this build; stale responses are ignored when inputs change.

### Choreography

Uses five deterministic seven-second cues—The Polar Arc, Crossing Light, A Place on Earth, Two Eyes, and Coverage Bloom—and supports Pause, Previous, Next, Exit, and Replay. Starting pauses the simulation clock; exiting returns to Orbital Proscenium and resumes it.

## Camera contract

Canonical states:

1. **Orbital Proscenium** (`overview`)
2. **Polar Passage** (`orbit`)
3. **Nadir Descent** (`nadir`)
4. **Horizon Trace** (`groundTrack`)
5. **Bloom Compare** (`coverage`)

`Reset view` transitions to Orbital Proscenium while preserving time, selection, AOI, filters, and layers. `Reset all` is a separately confirmed destructive action.

Follow rules:

- `F` or the `Follow` button enters Polar Passage for the selected satellite.
- If there is no selection, Follow is disabled with an explanation.
- Near / Standard / Wide change offset, not target or simulation speed.
- Orbit view keeps the selected orbital plane readable.
- Nadir view looks toward the surface anchor with damped roll.
- Ground-track view looks forward along the local tangent with capped angular velocity.
- `F`, `X`, `Escape`, or direct camera manipulation exits follow.
- A satellite propagation failure exits follow, keeps selection, and announces the issue.
- Reduced motion commits camera states directly, with no inertial travel.

The shortest readable quaternion path is used. No automated transition exceeds a half-turn without an intermediate reframe. Auto-rotate never begins during or immediately after active input.

## Globe input and picking

- Primary drag: orbit camera.
- Wheel/pinch: clamped zoom.
- Click/tap on satellite marker: select and open inspector.
- Click/tap on Earth in Overview: move the geographic cursor only; it does not silently create an AOI.
- Hover may preview an anchor but never becomes the only means of selection.
- Satellite markers have stable screen-space bounds and a separate exact world anchor.
- The DOM satellite picker and Data table provide equivalent selection.
- When markers overlap, selected object wins, then nearest screen depth, then stable catalogue order.

Picking must not allocate objects on every pointer move. Touch picking uses a forgiving target radius without shifting the visual anchor.

## Satellite selection

Selection:

- updates inspector, orbit, past/future track, ground track, footprint, eclipse bands, and available AOI event;
- retains current camera state unless Follow is already active;
- is announced once in the polite live region;
- serializes to share state by stable object ID, never array index.

`[` and `]` select previous/next item in deterministic catalogue order and wrap at the ends.

## Time and timeline

- `Space` toggles play/pause.
- Speed choices are exactly `1×`, `60×`, `600×`, and `3600×`.
- Ranges are `6 h`, `24 h`, `3 d`, and `7 d`.
- Scrubbing does not automatically pause simulation. Pointer-down records the current UTC as the scrub origin; range changes update UTC, and pointer/key release recentres the visual slider.
- The current UTC label updates at a human-readable cadence while positions continue smoothly in render state.
- Sunlight/eclipsed background bands are generated for the selected satellite and visible range from propagated positions plus the approximate cylindrical Earth-umbra test. State-transition ticks use the sampled band boundaries.
- Timeline opportunity bands are visual spans sourced from sampled windows; the AOI inspector provides keyboard-operable opportunity rows and Previous/Next time controls.
- Activating an inspector opportunity row moves the shared UTC to that window.

The timeline supports native pointer, touch, and keyboard range-input semantics. Its `0–100` slider is mapped around the current UTC; the current store does not enforce a separate frozen-data date clamp.

## AOI drawing

Available tools are Point, Circle, Rectangle, and Polygon. Point, Circle, and Rectangle accept one surface hit and commit deterministic representative geometry centred on it. Polygon accepts successive globe hits, updates its centre/radius as vertices are added, and is capped at 12 vertices.

Rules:

- `A` enters AOI mode; it does not immediately place geometry.
- The visible instruction says `Click the globe to place the geometry`.
- One valid surface pick commits Point, Circle, or Rectangle. Polygon remains transient until at least three vertices exist and the user activates `Finish polygon`.
- Polygon exposes `Undo vertex` after the second point. It does not support dragging vertices or self-intersection repair.
- `Escape`/`X` leaves the transient mode without deleting an already committed AOI.
- Longitudes normalize for storage/export.
- AOI area, sun elevation, overlap, and window confidence display approximate/demo precision.
- Replacing/clearing an AOI invalidates dependent visual state in one state change.

The inspector sends `generateOpportunityWindows` work to the orbit module worker and screens the selected/all synthetic spacecraft over the next six hours at a 120-second step. The timeline uses the same worker-backed generator over its surrounding `6 h`, `24 h`, `3 d`, or `7 d` range with an adaptive step of 30–302 seconds for those current choices. These are propagated, sampled ground-track screens—not rigorous sensor-tasking intersections. Loading, worker failure, and an empty result have distinct UI states; no placeholder opportunity rows are fabricated.

## Sensor footprints and off-nadir

- The footprint samples a generic cone boundary and intersects each ray with the smooth WGS84 reference ellipsoid, exposing fill, outline, anchor, and look direction. It may claim a ray–WGS84 intersection but never a physical payload/tasking envelope.
- The stage passes the selected object’s catalogue swath directly into the visible footprint. Sensor type changes display color, opacity, and along-track aspect; these visual distinctions are not calibrated payload models.
- Off-nadir slider clamps to the selected object's `offNadirLimitDeg`; zero is nadir.
- Changing off-nadir updates the visible footprint. Opportunity screening uses each catalogue object’s authored off-nadir limit rather than the current preview angle.
- Optical and hyperspectral footprints receive a red eclipse warning treatment; the optical fill is additionally dimmed. Other categories are not treated as illumination-limited in the footprint layer.
- SAR, thermal, hyperspectral, weather, ocean, and communications remain synthetic catalogue/display categories. This build does not implement calibrated scanning laws, sensor-specific tasking, or separate measurement products for them.

No footprint claims to reproduce a real instrument or tasking envelope.

## Coverage Bloom

The scene accepts constellation A, constellation B, and A/B/Difference views. For each side it propagates every selected constellation member across the timeline range centred on the current simulated hour: `6 h` and `24 h` use a 300-second step, `3 d` uses 600 seconds, and `7 d` uses 1,200 seconds. A module worker accumulates catalogue-swath footprint touches on the deterministic 4° pseudo-hex grid. A/B render sampled observation counts. Difference keeps `visitsA - visitsB`: ultraviolet encodes positive/A-leading cells, amber encodes negative/B-leading cells, and brightness scales with absolute magnitude.

The stage query is keyed by simulated UTC hour, range, A, and B; switching the comparison tab reuses the two results. It is deterministic and source-backed, but remains a sampled demonstration rather than a propagated acquisition promise. Already-running worker requests are not cooperatively cancelled, although stale responses are ignored. Snapshot export is the current canvas PNG without a separate metadata sidecar.

## Sunlight Lab

- Date/time control changes the shared UTC clock.
- Earth lighting, the subsolar marker, Sun/Moon scene directions, AOI solar elevation, and sublunar latitude update from the shared clock.
- AOI solar elevation and optical feasibility use Astronomy Engine observer/horizon calculations; the displayed incidence is their complementary angle.
- The compact `Satellite: SUNLIT/ECLIPSED` row is recomputed from propagated position and the approximate cylindrical Earth-umbra test. The `Moon shadow demo` remains illustrative and is not a lunar-eclipse prediction.
- No control is labelled weather forecast; cloud is always `Synthetic cloud`.

## Inspector and panels

The satellite inspector presents Name, Sensor, Orbit, Altitude, Inclination, Period, Swath, Demo resolution, sensor-mode label, Illumination, next synthetic AOI pass, follow controls, off-nadir control, and Method. The AOI inspector presents geometry controls, centre, approximate area, daylight, opportunity count/best overlap, sampled opportunity rows, and edit/clear actions.

Panels:

- use hairline sections, not KPI cards;
- close on `Escape`/`X` where appropriate;
- return focus to their opener;
- are non-modal on desktop unless they require confirmation;
- become a full-height dialog-style sheet on mobile, move focus into the sheet on open, and return focus to the handle on close; a full Tab-cycle focus trap is not implemented;
- never cover the only exit control.

Methodology, Sources/Credits, Shortcuts, Performance, and Data table are available without selecting a satellite.

## Idle chrome

After a quiet interval, non-essential chrome may reduce opacity but never disappears entirely. Idle is cancelled by pointer movement, touch, key input, focus movement, live-region-relevant state change, paused choreography, or an open panel. Idle fading is disabled for reduced motion, keyboard-only navigation, and when a modal/sheet is open.

## Keyboard reference

| Key | Action |
| --- | --- |
| `Enter` | Enter intro or activate focused primary action |
| `Space` | Play/pause |
| `F` | Follow/exit follow |
| `A` | Toggle AOI mode |
| `S` | Sunlight Lab |
| `C` | Coverage Bloom |
| `R` | Reset view |
| `Shift+R` | Reset all, after confirmation |
| `[` / `]` | Previous/next satellite |
| `1` / `2` / `3` | Overview / AOI / Sunlight |
| `?` | Shortcuts |
| `M` | Methodology |
| `P` | Performance |
| `X` / `Escape` | Exit current transient state |

Shortcut handling ignores unmodified keys from input, textarea, select, contenteditable, slider, or browser/system-reserved contexts.

## Exports

Every export is initiated by the user and generated locally.

- **Current frame PNG:** current scene canvas without a metadata footer; unavailable in static fallback.
- **AOI opportunity CSV:** a UTF-8 header and the currently generated selected-satellite rows with UTC ISO 8601 fields and units in column names; it has no separate metadata preamble. While calculation is running or failed, export is refused. With no sampled pass, the export is header-only.
- **Selected object JSON:** exports the selected frozen catalogue record plus export/simulated time, mode, speed, follow view, current AOI, disclosure, and method. It is not a complete scene archive.
- **Shareable URL:** copies bounded mode/time/selection/constellation-A/speed/follow/AOI/layer query state. Invalid/unknown fields fall back safely. Point, circle, rectangle, and polygon AOIs are restored. Polygon vertices survive; a rectangle is converted into the editor’s representative centre/radius state, so a later re-export need not reproduce independent original bounds. Constellation B, comparison tab, timeline range, render quality, and off-nadir angle are not serialized.
- **Ground-track SVG:** plots a sampled propagated track for approximately one orbital period before and after the current time at a 45-second step, split at the antimeridian and labelled synthetic.
- **Coverage snapshot:** exports the current WebGL canvas as PNG; no JSON/embedded metadata sidecar is generated in this build.

Downloaded filenames use stable ASCII and object IDs where applicable; frame, CSV, and coverage filenames are fixed. Export never sends data to a server.

## Persistence and reset

The persisted Zustand subset contains only render quality, layer toggles, simulation speed, and selected satellite ID. AOI, time, mode, follow, coverage state, choreography, and whether the intro has been entered are not persisted.

- URL state takes precedence over local resumable state.
- `Reset view` changes only the camera.
- `Reset all` clears app-owned localStorage, stops choreography, removes AOI, restores the default seed/time/layers/quality, and remains in the entered Overview scene. It does not terminate an already-running worker request; input-key checks prevent stale results from replacing newer scene queries.
- The reset confirmation names what will be cleared.

## Errors and fallback

- If WebGL2 is unavailable or a query explicitly requests `renderer=static`, the static intro/fallback image is used from entry. A live-canvas WebGL context loss replaces the canvas after a 250 ms detached-canvas guard; the scene error boundary catches render errors directly.
- The DOM catalogue, Data table, time controls, methodology, sources, and non-canvas exports remain usable in fallback.
- The worker protocol returns bounded error responses. Visible opportunity and coverage work normally runs through one module-worker client; if the Worker API is unavailable, the client dynamically invokes the same request handler on the main thread.
- This build has no explicit context-recovery or asset-specific Retry control.
- No failure state displays fabricated current values.

## Accessibility announcements

Use a polite live region for: simulation played/paused, speed, selected satellite, scene mode, follow entered/exited, AOI committed/invalid, opportunity calculation complete, export complete/failed, renderer fallback, and choreography pause/end.

Do not announce clock ticks, per-frame positions, hover previews, or progress more often than meaningful stage changes.
