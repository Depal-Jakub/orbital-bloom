# ORBITAL BLOOM Design Specification

## Design intent

**Direction:** cinematic orbital instrument.

The experience should feel like a precision optical instrument projected across a dark mission theatre: calm, exact, and time-driven. It is not a dashboard, glass-card gallery, game HUD, or mineral/material study. The globe is the stage; interface chrome is a thin set of rails, calibration marks, labels, and translucent scrims that make the scene operable without enclosing it.

The design is judged against the generated references:

- `docs/concepts/orbital-bloom-desktop.png`
- `docs/concepts/orbital-bloom-mobile.png`
- `docs/concepts/orbital-bloom-intro.png`
- `public/assets/orbital-intro.jpg`

Concept imagery is direction, not a pixel-perfect source of truth. Accessibility, legibility, real data geometry, and performance take precedence.

## First and final frames

### First frame — “Before the clock”

- Earth fills roughly 46–58% of the short viewport dimension and is partially in darkness.
- One restrained aurora-cyan orbital line crosses a thin atmospheric rim.
- A single satellite passes the terminator; its screen-space marker remains exact but is not physically scaled.
- The title `ORBITAL BLOOM`, subtitle `Thirty-six synthetic eyes around Earth`, and `Enter orbit` action sit in a quiet editorial lockup.
- A small `Frozen synthetic catalogue` note is visible before entry.
- No orbit swarm, KPI cards, auto-playing sound, or busy telemetry competes with the title.

### Handoff frame — “UTC begins”

After entry, UTC appears first, orbit lines resolve in a staged sequence, and the timeline grows from its center. The selected satellite performs one readable crossing. At the end of the transition the interface stops choreographing and user input has full priority.

### Final frame — “Instrument at rest”

Leaving the choreography returns to **Orbital Proscenium** with simulation state preserved, one selected object, a legible timeline, and no modal. Replaying is explicit. The application never traps the user in a trailer loop.

## Color system

| Token | Value | Use |
| --- | --- | --- |
| `--space-black` | `#03050A` | stage and page background |
| `--deep-blue` | `#071329` | panels, night-side lift, low-frequency layers |
| `--moon-white` | `#F4F6FF` | primary text and selected anchors |
| `--aurora-cyan` | `#4CF4E8` | primary action, optical/active state, focus accents |
| `--ultraviolet` | `#8465FF` | coverage comparison, hyperspectral, future track |
| `--solar-amber` | `#FFB347` | sunlight, day bands, warnings that are not errors |
| `--critical-red` | `#FF4D6D` | destructive reset, invalid geometry, unavailable state |
| `--orbit-gray` | `#6A7388` | inactive lines, secondary telemetry |

Supporting alpha tokens derive from these exact colors; do not introduce unrelated saturated hues. Panels use `rgba(7, 19, 41, 0.74–0.88)` with a 1 px low-contrast edge. Blur is limited to `8px` desktop and disabled in Low quality. Bloom is local to selected anchors or genuine illumination; it must not wash out text or orbit geometry.

Coverage Bloom ramps from space black → deep blue → aurora cyan → ultraviolet. Difference mode uses diverging ultraviolet / neutral deep blue / aurora cyan and adds `A higher`, `Equal`, `B higher` text/pattern cues. Critical red never encodes a routine sensor category.

Minimum contrast:

- normal text: 4.5:1;
- large text and non-text UI boundaries: 3:1;
- disabled text may be lower only when the same state is semantically exposed.

## Typography

- **Sora**: titles, mode names, action labels, and major section headings.
- **IBM Plex Mono**: UTC, orbital elements, coordinates, event times, debug metrics, and tabular data.
- System fallbacks are bundled in the CSS stack for slow/offline font loading.

Recommended scale:

| Role | Desktop | Mobile | Tracking |
| --- | --- | --- | --- |
| Intro title | clamp `56–96px` | `40–58px` | `-0.045em` |
| Mode name | `24–32px` | `20–26px` | `-0.025em` |
| Panel title | `14px` | `14px` | `0.08em` uppercase |
| Body | `13–15px` | `14–16px` | normal |
| Label | `10–12px` | `11–12px` | `0.10em` uppercase |
| Telemetry | `11–13px` | `12–13px` | tabular numbers |

Text is intentionally sparse. Avoid paragraphs over 70 characters per line inside overlays. Methodology and Sources may use a readable 60–72 character measure.

## Spacing, rhythm, and geometry

Base spacing scale: `4, 8, 12, 16, 24, 32, 48, 64px`.

- Global safe edge: `24px` desktop, `16px` tablet, `12px` mobile plus safe-area insets.
- Status rail height: `38px` desktop, `40px` mobile.
- Left satellite rail: `72–88px` collapsed, `248px` expanded.
- Inspector: `320–368px`, never more than 30vw on large desktop.
- Timeline: `116–152px` expanded desktop; `84–112px` mobile scrubber.
- Corners: `0–4px` for rails, `6px` for compact controls, `10px` only for mobile sheet. No pill shapes except binary segmented controls and status dots.
- Dividers: 1 CSS px with `moon-white` at 10–16% opacity.
- Control height: 32–36px desktop; minimum touch target 44px mobile.

Line weight encodes hierarchy: `1px` inactive orbit, `1.5px` active future track, `2px` selected geometry. Dashed segments encode projections or uncertainty, never decoration.

## Desktop layout

The canvas occupies the viewport and remains the only visual stage.

1. **Top status rail:** brand mark, Frozen synthetic catalogue, UTC, play state, speed, renderer/quality, fullscreen/menu.
2. **Left satellite rail:** vertical selector with constellation grouping. It never becomes a card grid.
3. **Right context inspector:** contextual sections separated by hairlines; it opens only when there is meaningful selection or methodology content.
4. **Bottom orbital timeline:** full-width central instrument with scrubber, scale, daylight/eclipses, opportunities, and event marks.
5. **Anchored labels:** projected from globe coordinates with collision limits and leader lines where needed.
6. **Transient mode title:** appears in the scene during mode changes, then yields to geometry.

At 1024 × 768, the inspector may overlay rather than reserve width, the left rail becomes icon-led, and the timeline loses secondary labels before shrinking its touch/keyboard targets.

## Mobile layout

Mobile is composed for the scene, not a scaled desktop:

- The globe remains full-screen and begins in Auto/Low quality.
- A top rail contains UTC, play/pause, and menu; secondary telemetry moves into the sheet.
- `Overview / AOI / Sunlight` is a three-way segmented mode switch below the safe top edge.
- Satellites form a horizontal, snap-scrolling carousel above the timeline.
- Timeline is a thumb-friendly scrubber at the bottom with play and speed.
- `Follow` is a persistent, explicit action when an object is selected.
- Inspector becomes a full-height, dismissible sheet with a visible drag handle, close button, focus trap, and restored focus.
- Touch zoom controls and `Reset orientation` remain available even when pinch gestures are difficult.
- Labels are limited to selected object, AOI, subsolar point, and at most two contextual neighbours.
- Portrait is primary. In landscape the timeline compresses, controls use left/right safe areas, and the inspector takes at most 54% of width.

Canvas gestures use `touch-action: none` only on the canvas interaction surface. Sheets, carousel, and timeline preserve their expected scrolling gestures.

## Component language

- Icons are 1.5 px optical-line symbols in a 16 or 20 px grid, with rounded line joins only where physically meaningful.
- Buttons have transparent or deep-blue surfaces, precise hairline borders, and short verb labels.
- Selected state adds a moon-white anchor plus an aurora-cyan edge; hover alone never conveys selection.
- Tooltips appear after a deliberate hover/focus delay and remain dismissible.
- Range inputs show exact monospaced values and a visible track/fill.
- Legends combine color with label, hatch/line style, or symbol.
- Empty states explain the next useful action (`Define an AOI to calculate synthetic passes`) rather than displaying zero KPI tiles.

### State treatments

- **Hover:** +8% surface luminance, no scale bounce.
- **Focus-visible:** 2 px aurora-cyan outline with 2 px offset.
- **Active/pressed:** moon-white label and a 1 px inset edge.
- **Selected:** persistent anchor/edge and `aria-pressed` or selected semantics.
- **Disabled:** reduced opacity plus a reason in tooltip/help text; pointer and keyboard activation are blocked.
- **Loading:** staged progress text (`Catalogue`, `Earth textures`, `Orbit geometry`, `Scene ready`) and no indeterminate flashing.
- **Error:** critical-red edge and plain-language recovery action.

## Labels and telemetry

- Labels use sentence case; short control verbs are preferred.
- UTC is formatted as `YYYY-MM-DD HH:mm:ss UTC`.
- Latitude and longitude include hemisphere or explicit signed degrees consistently.
- Units are never omitted from altitude, swath, resolution, period, angle, and duration.
- Precision matches the model: do not show sub-second window precision or centimetre resolution for approximate calculations.
- Synthetic/frozen status appears wherever a value could be mistaken for operational truth.
- Anchor lines terminate at the computed position; the marker may scale in screen space but its anchor does not move.

## Five canonical camera states

| State | ID | Composition | Entry/exit |
| --- | --- | --- | --- |
| Orbital Proscenium | `overview` | whole Earth, terminator readable, selected orbit restrained | default and reset destination |
| Polar Passage | `orbit` | selected satellite and orbital plane framed with a stable offset | follow distance can change without mode change |
| Nadir Descent | `nadir` | camera aligned from spacecraft toward its ellipsoid anchor | horizon roll is damped; no rapid inversion |
| Horizon Trace | `groundTrack` | forward tangent and next ground-track segment visible | heading changes are smoothed and rate-limited |
| Bloom Compare | `coverage` | Earth framed to reveal coverage or A/B difference and legend | exits to previous stable view or overview |

Bounds:

- perspective FOV: `30–52°`, default `38°`;
- minimum camera distance: enough to keep the near plane outside the ellipsoid and avoid surface clipping;
- maximum distance: Earth remains at least ~18% of viewport height;
- wheel/pinch zoom is exponential but clamped;
- follow has Near / Standard / Wide distances;
- user drag, zoom, AOI drawing, `Escape`, or reset immediately cancels the active camera tween.

## Choreography cues

The 30–45 second sequence uses data, not random trailer shots:

1. **Polar Gate** — selected polar plane resolves around Earth.
2. **Terminator Crossing** — time advances through a day/night crossing and illumination status changes.
3. **AOI Lock** — the camera reads a defined AOI and its next approximate window.
4. **Dual Footprint** — optical and SAR footprints compare day/night behaviour.
5. **Coverage Bloom** — accumulated sampled coverage appears with an explicit legend.

It finishes in Orbital Proscenium. Pause, previous, next, exit, and replay are always present.

## Motion system

All 3D transitions read from one simulation/render clock. UI motion uses CSS or Motion but never starts independent perpetual timers.

| Motion | Duration | Easing |
| --- | --- | --- |
| Small UI state | `120–180ms` | `cubic-bezier(.2,.8,.2,1)` |
| Panel/sheet | `220–320ms` | `cubic-bezier(.22,1,.36,1)` |
| Camera reframe | `700–1400ms` | shortest-path smoothstep/quintic |
| Intro handoff | `1800–2600ms` total | staged, interruptible |
| Label fade | `120ms` in / `90ms` out | linear-to-ease-out |

Rules:

- no uncontrolled auto-rotate;
- no continuous UI pulsing;
- idle chrome fades only to a still-legible state after pointer, keyboard, touch, and screen-reader state are accounted for;
- camera roll is minimized and angular velocity is capped;
- follow uses a spring/damped target, not a rigid camera parent;
- every automated sequence is pausable and skippable.

With `prefers-reduced-motion: reduce`, camera and panel transitions become immediate, intro orbit drawing is skipped, idle fading is disabled, choreography advances as discrete user-controlled steps, and no parallax or animated blur remains. Simulation time may still advance when the user presses Play because that is the core data operation.

## Scene rendering rules

- Use one React Three Fiber/Three.js canvas and one globe.
- Earth is a local-texture WGS84-like ellipsoid or visually equivalent normalized mesh.
- Atmosphere is a restrained rim; no full-screen additive haze.
- City lights are masked to the night side.
- Stars are static or slowly camera-relative, seeded, and non-flickering.
- Inactive orbit count is limited by quality mode; selected orbit always has past/future distinction.
- Footprint fill opacity stays low enough to preserve surface context and includes an outline/anchor.
- Sensor differences are encoded with geometry/line treatment as well as color.
- Low quality removes clouds/blur first, then lowers track sampling and label density; it does not remove the selected satellite or AOI.

## Accessibility review gates

- UI order follows status rail → satellite selector → scene actions → inspector → timeline → utility panels.
- A skip link moves focus to the descriptive data view.
- All controls are operable with keyboard and have visible labels or accessible names.
- Canvas-only selection has an equivalent list/table action.
- A polite live region announces play/pause, speed, selected object, mode, and completed AOI drawing without announcing every simulation tick.
- Focus is trapped only in true modal/sheet contexts and returns to the opener.
- No flashing above three times per second; starfield never twinkles.
- Text remains usable at 200% zoom and with 320 CSS px viewport width.
- Forced-colors mode retains outlines, control boundaries, and selected state.
