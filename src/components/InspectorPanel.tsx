import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownToLine,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crosshair,
  FileJson,
  FileSpreadsheet,
  ImageDown,
  Minus,
  Plus,
  RotateCcw,
  ScanLine,
  X,
} from "lucide-react";
import { constellations, getSatelliteById, syntheticCatalogue } from "../data/catalog";
import { toAoiGeometry } from "../lib/aoi";
import { downloadCanvas, downloadText } from "../lib/download";
import { formatUtc } from "../lib/format";
import { approximateSunElevationDeg } from "../lib/orbit/geo";
import { classifyEarthIllumination } from "../lib/orbit/illumination";
import { propagateSatellite } from "../lib/orbit/propagation";
import {
  createOrbitRequestId,
  runOrbitWorker,
} from "../lib/orbitWorkerClient";
import { createShareableUrl } from "../lib/orbit/urlState";
import type { OpportunityWindow, SyntheticSatellite } from "../lib/orbit/types";
import {
  type AoiShape,
  type FollowView,
  type LayerState,
  useOrbitalStore,
} from "../state/useOrbitalStore";

const followViews: Array<{ id: Exclude<FollowView, "off">; label: string }> = [
  { id: "orbit", label: "Orbit" },
  { id: "nadir", label: "Nadir" },
  { id: "ground-track", label: "Track" },
];

const aoiTools: Array<{ id: AoiShape; label: string }> = [
  { id: "point", label: "Point" },
  { id: "circle", label: "Circle" },
  { id: "rectangle", label: "Rectangle" },
  { id: "polygon", label: "Polygon" },
];

const sheetViewportQuery = "(max-width: 760px), (max-width: 900px) and (max-height: 500px)";

function useSheetViewport() {
  const [matches, setMatches] = useState(() => window.matchMedia(sheetViewportQuery).matches);

  useEffect(() => {
    const query = window.matchMedia(sheetViewportQuery);
    const update = () => setMatches(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return matches;
}

const layerLabels: Record<keyof LayerState, string> = {
  clouds: "Synthetic clouds",
  stars: "Star field",
  orbitLabels: "Orbit labels",
  graticule: "Graticule",
  groundTrack: "Ground track",
  footprints: "Sensor footprints",
  moon: "Moon & sublunar point",
};

const sensorModeLabels: Record<SyntheticSatellite["sensorType"], string> = {
  optical: "DAYLIGHT / CLOUD SENSITIVE",
  sar: "ALL-WEATHER STRIP",
  thermal: "THERMAL CONTRAST",
  hyperspectral: "SPECTRAL SWATH",
  weather: "WIDE-AREA SCAN",
  ocean: "OCEAN PASS",
  communications: "REFERENCE COVERAGE",
};

interface DisplayOpportunity {
  start: number;
  duration: number;
  sun: number;
  look: number;
  overlap: number;
  cloud: number;
  confidence: string;
  satelliteName: string;
  sensor: OpportunityWindow["sensorType"];
}

interface OpportunityQuery {
  key: string;
  windows: DisplayOpportunity[];
  status: "loading" | "ready" | "error";
  error?: string;
}

const mapOpportunity = (window: OpportunityWindow): DisplayOpportunity => ({
  start: window.start.getTime(),
  duration: window.durationSeconds,
  sun: Math.round(window.sunElevationDeg),
  look: Math.round(window.lookAngleDeg),
  overlap: Math.round(window.overlapPercent),
  cloud: Math.round(window.syntheticCloudPercent),
  confidence: window.confidence.toUpperCase(),
  satelliteName: window.satelliteName,
  sensor: window.sensorType,
});

function useOpportunityWindows(
  satellites: readonly SyntheticSatellite[],
  fallbackSatelliteId: string,
  timeMs: number,
) {
  const aoi = useOrbitalStore((state) => state.aoi);
  const timeBucket = Math.floor(timeMs / 3_600_000) * 3_600_000;
  const satelliteIds = satellites.map((satellite) => satellite.id).join(",");
  const aoiKey = JSON.stringify(aoi);
  const queryKey = `${satelliteIds}|${fallbackSatelliteId}|${timeBucket}|${aoiKey}`;
  const [query, setQuery] = useState<OpportunityQuery>({
    key: "",
    windows: [],
    status: "loading",
  });

  useEffect(() => {
    let cancelled = false;
    setQuery({ key: queryKey, windows: [], status: "loading" });
    void runOrbitWorker({
      type: "opportunities",
      requestId: createOrbitRequestId("opportunity"),
      satelliteIds: satellites.map((satellite) => satellite.id),
      aoi: toAoiGeometry(aoi),
      startUtc: new Date(timeBucket).toISOString(),
      endUtc: new Date(timeBucket + 6 * 3_600_000).toISOString(),
      stepSeconds: 120,
    })
      .then((response) => {
        if (cancelled || response.type !== "opportunities") return;
        setQuery({
          key: queryKey,
          windows: response.windows.slice(0, 8).map(mapOpportunity),
          status: "ready",
        });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setQuery({
          key: queryKey,
          windows: [],
          status: "error",
          error: error instanceof Error ? error.message : "Opportunity calculation failed.",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [aoi, aoiKey, fallbackSatelliteId, queryKey, satelliteIds, satellites, timeBucket]);

  return query.key === queryKey
    ? query
    : { key: queryKey, windows: [], status: "loading" as const };
}

function InspectorHeader({
  title,
  subtitle,
  onClose,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
}) {
  return (
    <header className="inspector-header">
      <div>
        <strong>{title}</strong>
        {subtitle && <span>{subtitle}</span>}
      </div>
      <div>
        <button type="button" aria-label="Close panel" onClick={onClose}>
          <X aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}

function TelemetryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="telemetry-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function SatelliteInspector() {
  const selectedId = useOrbitalStore((state) => state.selectedId);
  const timeMs = useOrbitalStore((state) => state.simulatedTimeMs);
  const offNadirDeg = useOrbitalStore((state) => state.offNadirDeg);
  const setOffNadir = useOrbitalStore((state) => state.setOffNadir);
  const followView = useOrbitalStore((state) => state.followView);
  const setFollowView = useOrbitalStore((state) => state.setFollowView);
  const followDistance = useOrbitalStore((state) => state.followDistance);
  const cycleFollowDistance = useOrbitalStore((state) => state.cycleFollowDistance);
  const beginAoi = useOrbitalStore((state) => state.beginAoi);
  const satellite = getSatelliteById(selectedId) ?? syntheticCatalogue[0];
  const satellitesForWindow = useMemo(() => [satellite], [satellite]);
  const opportunityQuery = useOpportunityWindows(satellitesForWindow, satellite.id, timeMs);
  const nextOpportunity = opportunityQuery.windows[0];
  const illumination = useMemo(() => {
    const at = new Date(timeMs);
    return classifyEarthIllumination(
      propagateSatellite(satellite, at).eciPositionKm,
      at,
    );
  }, [satellite, timeMs]);

  return (
    <>
      <InspectorHeader
        title={satellite.name}
        subtitle={satellite.sensorType.toUpperCase()}
        onClose={() => useOrbitalStore.getState().setPanel("none")}
      />
      <section className="inspector-section telemetry-section">
        <TelemetryRow label="Orbit" value={satellite.orbitClass.replace("-", " ").toUpperCase()} />
        <TelemetryRow label="Altitude" value={`${satellite.altitudeKm.toLocaleString()} km`} />
        <TelemetryRow label="Inclination" value={`${satellite.inclinationDeg.toFixed(2)}°`} />
        <TelemetryRow label="Period" value={`${satellite.periodMinutes.toFixed(1)} min`} />
        <TelemetryRow label="Swath" value={`${satellite.swathWidthKm.toLocaleString()} km`} />
        <TelemetryRow label="Resolution demo" value={`${satellite.nominalResolutionM.toLocaleString()} m`} />
        <TelemetryRow label="Sensor mode" value={sensorModeLabels[satellite.sensorType]} />
        <TelemetryRow
          label="Illumination"
          value={illumination === "sunlit" ? "SUNLIT" : "ECLIPSED"}
        />
      </section>

      <section className="inspector-section">
        <div className="section-heading">
          <span>Next AOI pass</span>
          <strong>
            {opportunityQuery.status === "loading"
              ? "CALCULATING"
              : nextOpportunity
                ? formatUtc(nextOpportunity.start, true)
                : opportunityQuery.status === "error"
                  ? "UNAVAILABLE"
                  : "NO PASS · 6 H"}
          </strong>
        </div>
        {nextOpportunity ? (
          <div className="event-summary">
            <span>
              <i className="is-cyan" />
              {nextOpportunity.overlap}% overlap
            </span>
            <span>
              <i className="is-amber" />
              {nextOpportunity.sun}° sun
            </span>
          </div>
        ) : (
          <p className="microcopy">
            {opportunityQuery.status === "error"
              ? opportunityQuery.error
              : "No sampled AOI intersection in the current six-hour window."}
          </p>
        )}
      </section>

      <section className="inspector-section">
        <div className="section-heading">
          <span>Follow satellite</span>
          <button type="button" className="tiny-action" onClick={cycleFollowDistance}>
            Distance {followDistance}
          </button>
        </div>
        <div className="segmented-control">
          {followViews.map((view) => (
            <button
              type="button"
              key={view.id}
              className={followView === view.id ? "is-active" : ""}
              onClick={() => setFollowView(followView === view.id ? "off" : view.id)}
            >
              {view.label}
            </button>
          ))}
        </div>
      </section>

      <section className="inspector-section">
        <div className="section-heading">
          <label htmlFor="off-nadir">Off-nadir</label>
          <strong>{offNadirDeg > 0 ? "+" : ""}{offNadirDeg}°</strong>
        </div>
        <input
          id="off-nadir"
          className="instrument-range"
          type="range"
          min={-satellite.offNadirLimitDeg}
          max={satellite.offNadirLimitDeg}
          step={1}
          value={offNadirDeg}
          style={
            {
              "--range-value": `${((offNadirDeg + satellite.offNadirLimitDeg) / (satellite.offNadirLimitDeg * 2)) * 100}%`,
            } as React.CSSProperties
          }
          onChange={(event) => setOffNadir(Number(event.target.value))}
        />
        <div className="range-ends">
          <span>−{satellite.offNadirLimitDeg}°</span>
          <span>+{satellite.offNadirLimitDeg}°</span>
        </div>
      </section>

      <section className="inspector-section method-strip">
        <span>Method</span>
        <strong>SGP4 / DEMO OMM</strong>
      </section>

      <button type="button" className="wide-instrument-action" onClick={() => beginAoi()}>
        Define AOI <ScanLine aria-hidden="true" />
      </button>
    </>
  );
}

function AoiInspector() {
  const aoi = useOrbitalStore((state) => state.aoi);
  const aoiTool = useOrbitalStore((state) => state.aoiTool);
  const aoiDrawing = useOrbitalStore((state) => state.aoiDrawing);
  const setAoiTool = useOrbitalStore((state) => state.setAoiTool);
  const beginAoi = useOrbitalStore((state) => state.beginAoi);
  const clearAoi = useOrbitalStore((state) => state.clearAoi);
  const setAoi = useOrbitalStore((state) => state.setAoi);
  const setTime = useOrbitalStore((state) => state.setTime);
  const timeMs = useOrbitalStore((state) => state.simulatedTimeMs);
  const selectedId = useOrbitalStore((state) => state.selectedId);
  const opportunityQuery = useOpportunityWindows(syntheticCatalogue, selectedId, timeMs);
  const opportunities = opportunityQuery.windows;
  const nextOpportunity = opportunities[0];
  const aoiSunElevation = useMemo(() => {
    const center = aoi?.center ?? [13.4, 52.2];
    return approximateSunElevationDeg(new Date(timeMs), {
      latitudeDeg: center[1],
      longitudeDeg: center[0],
    });
  }, [aoi, timeMs]);

  return (
    <>
      <InspectorHeader
        title="AREA OF INTEREST"
        subtitle={aoiDrawing ? "SELECT ON GLOBE" : aoi ? aoi.shape.toUpperCase() : "NOT DEFINED"}
        onClose={() => useOrbitalStore.getState().setPanel("none")}
      />
      <section className="inspector-section">
        <span className="control-label">Geometry tool</span>
        <div className="aoi-tool-grid">
          {aoiTools.map((tool) => (
            <button
              type="button"
              key={tool.id}
              className={aoiTool === tool.id ? "is-active" : ""}
              onClick={() => {
                setAoiTool(tool.id);
                beginAoi(tool.id);
              }}
            >
              {tool.label}
            </button>
          ))}
        </div>
        <p className="microcopy">
          {aoiDrawing ? "Click the globe to place the geometry." : "Approximate ellipsoid intersection; synthetic opportunities."}
        </p>
      </section>
      {aoi && (
        <section className="inspector-section telemetry-section">
          <TelemetryRow
            label="Center"
            value={`${aoi.center[1].toFixed(2)}°, ${aoi.center[0].toFixed(2)}°`}
          />
          <TelemetryRow label="Area" value={`≈ ${Math.round(Math.PI * aoi.radiusKm ** 2).toLocaleString()} km²`} />
          <TelemetryRow
            label="Daylight"
            value={aoiSunElevation >= 0 ? "DAYLIGHT" : aoiSunElevation > -6 ? "TWILIGHT" : "NIGHT"}
          />
          <TelemetryRow
            label="Opportunities"
            value={opportunityQuery.status === "loading" ? "…" : String(opportunities.length)}
          />
          <TelemetryRow
            label="Best overlap"
            value={opportunities.length > 0 ? `${Math.max(...opportunities.map((row) => row.overlap))}%` : "—"}
          />
        </section>
      )}
      <section className="inspector-section">
        <div className="section-heading">
          <span>Opportunity windows</span>
          <strong>NEXT 6 H</strong>
        </div>
        <div className="opportunity-list">
          {opportunityQuery.status === "loading" && (
            <p className="microcopy">Sampling propagated ground tracks…</p>
          )}
          {opportunityQuery.status === "error" && (
            <p className="microcopy">{opportunityQuery.error}</p>
          )}
          {opportunityQuery.status === "ready" && opportunities.length === 0 && (
            <p className="microcopy">No sampled passes in the next six hours.</p>
          )}
          {opportunities.slice(0, 3).map((row, index) => (
            <button type="button" key={row.start} onClick={() => setTime(row.start)}>
              <span>{formatUtc(row.start, true)}</span>
              <strong>{row.overlap}%</strong>
              <small>{row.satelliteName} · {row.sun}° sun · {row.look}° look</small>
              <i className={index === 0 ? "is-current" : ""} />
            </button>
          ))}
        </div>
        <div className="previous-next">
          <button
            type="button"
            disabled={!nextOpportunity}
            onClick={() => nextOpportunity && setTime(nextOpportunity.start - 45 * 60_000)}
          >
            <ChevronLeft aria-hidden="true" /> Previous
          </button>
          <button
            type="button"
            disabled={!nextOpportunity}
            onClick={() => nextOpportunity && setTime(nextOpportunity.start)}
          >
            Next <ChevronRight aria-hidden="true" />
          </button>
        </div>
      </section>
      <div className="inline-actions">
        {aoi?.shape === "polygon" && aoiDrawing && aoi.vertices.length >= 3 && (
          <button
            type="button"
            onClick={() => setAoi({ ...aoi, committed: true })}
          >
            <ScanLine aria-hidden="true" /> Finish polygon
          </button>
        )}
        {aoi?.shape === "polygon" && aoiDrawing && aoi.vertices.length > 1 && (
          <button
            type="button"
            onClick={() => {
              const vertices = aoi.vertices.slice(0, -1);
              setAoi({ ...aoi, vertices, committed: false });
            }}
          >
            <ChevronLeft aria-hidden="true" /> Undo vertex
          </button>
        )}
        <button type="button" onClick={() => beginAoi(aoiTool)}>
          <Crosshair aria-hidden="true" /> Redraw
        </button>
        <button type="button" onClick={clearAoi}>
          <X aria-hidden="true" /> Clear
        </button>
      </div>
    </>
  );
}

function SunlightInspector() {
  const timeMs = useOrbitalStore((state) => state.simulatedTimeMs);
  const setTime = useOrbitalStore((state) => state.setTime);
  const layers = useOrbitalStore((state) => state.layers);
  const toggleLayer = useOrbitalStore((state) => state.toggleLayer);
  const aoi = useOrbitalStore((state) => state.aoi);
  const selectedId = useOrbitalStore((state) => state.selectedId);
  const selectedSatellite = getSatelliteById(selectedId) ?? syntheticCatalogue[0];
  const [celestial, setCelestial] = useState({
    sunElevationDeg: 31.8,
    sublunarLatitudeDeg: -11.4,
  });
  const hours = new Date(timeMs).getUTCHours() + new Date(timeMs).getUTCMinutes() / 60;

  useEffect(() => {
    let cancelled = false;
    const center = aoi?.center ?? [13.4, 52.2];
    void import("astronomy-engine").then(
      (astronomy) => {
        if (cancelled) return;
        const date = new Date(timeMs);
        const observer = new astronomy.Observer(center[1], center[0], 0);
        const equatorial = astronomy.Equator(astronomy.Body.Sun, date, observer, true, true);
        const horizon = astronomy.Horizon(date, observer, equatorial.ra, equatorial.dec, "normal");
        const moonVector = astronomy.GeoVector(astronomy.Body.Moon, date, true);
        const moonEquatorial = astronomy.EquatorFromVector(moonVector);
        setCelestial({
          sunElevationDeg: horizon.altitude,
          sublunarLatitudeDeg: moonEquatorial.dec,
        });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [aoi, timeMs]);

  const opticalStatus =
    celestial.sunElevationDeg >= 10
      ? "OPTICAL FEASIBLE"
      : celestial.sunElevationDeg > -6
        ? "LOW LIGHT"
        : "DARKNESS";
  const satelliteIllumination = useMemo(() => {
    const at = new Date(timeMs);
    return classifyEarthIllumination(
      propagateSatellite(selectedSatellite, at).eciPositionKm,
      at,
    );
  }, [selectedSatellite, timeMs]);

  return (
    <>
      <InspectorHeader
        title="SUNLIGHT LAB"
        subtitle="ASTRONOMY ENGINE"
        onClose={() => useOrbitalStore.getState().setPanel("none")}
      />
      <section className="inspector-section">
        <div className="sun-disc" aria-hidden="true">
          <span />
        </div>
        <div className="sun-status">
          <strong>{opticalStatus}</strong>
          <span>
            Solar elevation at AOI {celestial.sunElevationDeg >= 0 ? "+" : ""}
            {celestial.sunElevationDeg.toFixed(1)}°
          </span>
        </div>
      </section>
      <section className="inspector-section">
        <div className="section-heading">
          <label htmlFor="sun-time">Time of day</label>
          <strong>{formatUtc(timeMs, true)}</strong>
        </div>
        <input
          id="sun-time"
          className="instrument-range is-amber"
          type="range"
          min={0}
          max={24}
          step={0.05}
          value={hours}
          style={{ "--range-value": `${(hours / 24) * 100}%` } as React.CSSProperties}
          onChange={(event) => {
            const date = new Date(timeMs);
            const hour = Number(event.target.value);
            date.setUTCHours(Math.floor(hour), Math.round((hour % 1) * 60), 0, 0);
            setTime(date.getTime());
          }}
        />
        <div className="range-ends">
          <span>00:00</span>
          <span>24:00</span>
        </div>
      </section>
      <section className="inspector-section telemetry-section">
        <TelemetryRow label="Terminator" value="VISIBLE" />
        <TelemetryRow
          label="Satellite"
          value={satelliteIllumination === "sunlit" ? "SUNLIT" : "ECLIPSED"}
        />
        <TelemetryRow label="AOI incidence" value={`${(90 - Math.max(-90, celestial.sunElevationDeg)).toFixed(1)}°`} />
        <TelemetryRow
          label="Sublunar point"
          value={`${Math.abs(celestial.sublunarLatitudeDeg).toFixed(1)}° ${celestial.sublunarLatitudeDeg >= 0 ? "N" : "S"}`}
        />
      </section>
      <label className="switch-row">
        <span>
          <strong>Moon shadow demo</strong>
          <small>Geometric illustration only</small>
        </span>
        <input type="checkbox" checked={layers.moon} onChange={() => toggleLayer("moon")} />
        <i aria-hidden="true" />
      </label>
    </>
  );
}

function CoverageInspector() {
  const selectedA = useOrbitalStore((state) => state.selectedConstellationA);
  const selectedB = useOrbitalStore((state) => state.selectedConstellationB);
  const compare = useOrbitalStore((state) => state.coverageCompare);
  const rangeHours = useOrbitalStore((state) => state.rangeHours);
  const setConstellation = useOrbitalStore((state) => state.setConstellation);
  const setCoverageCompare = useOrbitalStore((state) => state.setCoverageCompare);

  return (
    <>
      <InspectorHeader
        title="COVERAGE BLOOM"
        subtitle={`${rangeHours < 72 ? `${rangeHours} H` : `${rangeHours / 24} D`} · ${compare === "difference" ? "SIGNED A − B" : "OBSERVATION COUNT"}`}
        onClose={() => useOrbitalStore.getState().setMode("overview")}
      />
      <section className="inspector-section coverage-intro">
        <div className="coverage-swatch" aria-hidden="true" />
        <p>
          {compare === "difference"
            ? "Ultraviolet marks cells where A leads; amber marks cells where B leads."
            : "Intensity records approximate footprint visits on a deterministic 4° surface grid."}
        </p>
      </section>
      <section className="inspector-section">
        <label className="select-label">
          <span>Constellation A</span>
          <select value={selectedA} onChange={(event) => setConstellation("a", event.target.value)}>
            {constellations.map((constellation) => (
              <option key={constellation.id} value={constellation.id}>
                {constellation.name}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden="true" />
        </label>
        <label className="select-label">
          <span>Constellation B</span>
          <select value={selectedB} onChange={(event) => setConstellation("b", event.target.value)}>
            {constellations.map((constellation) => (
              <option key={constellation.id} value={constellation.id}>
                {constellation.name}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden="true" />
        </label>
      </section>
      <section className="inspector-section">
        <span className="control-label">Comparison</span>
        <div className="segmented-control">
          {(["a", "b", "difference"] as const).map((value) => (
            <button
              type="button"
              key={value}
              className={compare === value ? "is-active" : ""}
              onClick={() => setCoverageCompare(value)}
            >
              {value === "difference" ? "Δ" : value.toUpperCase()}
            </button>
          ))}
        </div>
      </section>
      <section className="inspector-section coverage-legend">
        <div className={`coverage-gradient ${compare === "difference" ? "is-difference" : ""}`} />
        <div>
          <span>{compare === "difference" ? "B leads" : "0 visits"}</span>
          <span>{compare === "difference" ? "A leads" : "12+ visits"}</span>
        </div>
      </section>
      <button
        type="button"
        className="wide-instrument-action"
        onClick={() => {
          const canvas = document.querySelector<HTMLCanvasElement>(".orbital-canvas canvas");
          if (canvas) downloadCanvas(canvas, "orbital-bloom-coverage.png");
        }}
      >
        Snapshot bloom <ImageDown aria-hidden="true" />
      </button>
    </>
  );
}

function LayersPanel() {
  const layers = useOrbitalStore((state) => state.layers);
  const toggleLayer = useOrbitalStore((state) => state.toggleLayer);
  const quality = useOrbitalStore((state) => state.quality);
  const setQuality = useOrbitalStore((state) => state.setQuality);

  return (
    <>
      <InspectorHeader
        title="SCENE LAYERS"
        subtitle="LOCAL ASSETS"
        onClose={() => useOrbitalStore.getState().setPanel("inspector")}
      />
      <section className="inspector-section switch-list">
        {(Object.keys(layerLabels) as Array<keyof LayerState>).map((key) => (
          <label className="switch-row" key={key}>
            <span>
              <strong>{layerLabels[key]}</strong>
              <small>{key === "clouds" ? "Deterministic demo layer" : key === "moon" ? "Optional" : "Scene overlay"}</small>
            </span>
            <input type="checkbox" checked={layers[key]} onChange={() => toggleLayer(key)} />
            <i aria-hidden="true" />
          </label>
        ))}
      </section>
      <section className="inspector-section">
        <span className="control-label">Render quality</span>
        <div className="segmented-control">
          {(["auto", "low", "high"] as const).map((value) => (
            <button
              type="button"
              key={value}
              className={quality === value ? "is-active" : ""}
              onClick={() => setQuality(value)}
            >
              {value}
            </button>
          ))}
        </div>
      </section>
      <div className="reset-actions">
        <button type="button" onClick={() => useOrbitalStore.getState().resetView()}>
          <RotateCcw aria-hidden="true" /> Reset view
        </button>
        <button
          type="button"
          onClick={() => {
            if (window.confirm("Reset all local ORBITAL BLOOM settings and the current scene?")) {
              useOrbitalStore.getState().resetAll();
            }
          }}
        >
          <X aria-hidden="true" /> Reset all
        </button>
      </div>
    </>
  );
}

function PerformancePanel() {
  const quality = useOrbitalStore((state) => state.quality);
  const [fps, setFps] = useState(60);

  useEffect(() => {
    let frames = 0;
    let previous = performance.now();
    let handle = 0;
    const measure = (now: number) => {
      frames += 1;
      if (now - previous >= 700) {
        setFps(Math.round((frames * 1000) / (now - previous)));
        frames = 0;
        previous = now;
      }
      handle = requestAnimationFrame(measure);
    };
    handle = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(handle);
  }, []);

  const canvas = document.querySelector<HTMLCanvasElement>(".orbital-canvas canvas");
  const dpr = canvas ? canvas.width / Math.max(1, canvas.clientWidth) : window.devicePixelRatio;

  return (
    <>
      <InspectorHeader
        title="PERFORMANCE"
        subtitle={quality.toUpperCase()}
        onClose={() => useOrbitalStore.getState().setPanel("inspector")}
      />
      <section className="performance-readout">
        <div>
          <strong>{fps}</strong>
          <span>FPS</span>
        </div>
        <div>
          <strong>{(1000 / Math.max(1, fps)).toFixed(1)}</strong>
          <span>MS / FRAME</span>
        </div>
      </section>
      <section className="inspector-section telemetry-section">
        <TelemetryRow label="Renderer" value={canvas ? "WEBGL 2" : "STATIC"} />
        <TelemetryRow label="DPR" value={dpr.toFixed(2)} />
        <TelemetryRow label="Draw calls" value="≈ 14" />
        <TelemetryRow label="Triangles" value="≈ 42K" />
        <TelemetryRow label="Texture memory" value="≈ 6.4 MB" />
      </section>
      <p className="panel-note">
        The loop pauses when the tab is hidden. DPR, orbit samples and cloud detail adapt to the selected quality.
      </p>
    </>
  );
}

function ExportPanel() {
  const selectedId = useOrbitalStore((state) => state.selectedId);
  const timeMs = useOrbitalStore((state) => state.simulatedTimeMs);
  const aoi = useOrbitalStore((state) => state.aoi);
  const satellite = getSatelliteById(selectedId) ?? syntheticCatalogue[0];
  const satellitesForWindow = useMemo(() => [satellite], [satellite]);
  const opportunityQuery = useOpportunityWindows(satellitesForWindow, selectedId, timeMs);
  const rows = opportunityQuery.windows;
  const mode = useOrbitalStore((state) => state.mode);
  const speed = useOrbitalStore((state) => state.speed);
  const followView = useOrbitalStore((state) => state.followView);
  const layers = useOrbitalStore((state) => state.layers);
  const selectedConstellationA = useOrbitalStore((state) => state.selectedConstellationA);
  const [notice, setNotice] = useState("");

  const notify = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2400);
  };

  const exportFrame = (filename: string) => {
    const canvas = document.querySelector<HTMLCanvasElement>(".orbital-canvas canvas");
    if (!canvas) return notify("Static fallback has no canvas.");
    downloadCanvas(canvas, filename);
    notify("PNG prepared.");
  };

  const exports = [
    {
      label: "Current frame PNG",
      icon: ImageDown,
      action: () => exportFrame("orbital-bloom-frame.png"),
    },
    {
      label: "AOI opportunity CSV",
      icon: FileSpreadsheet,
      action: () => {
        if (opportunityQuery.status === "loading") {
          notify("Opportunity calculation is still running.");
          return;
        }
        if (opportunityQuery.status === "error") {
          notify("Opportunity calculation is unavailable.");
          return;
        }
        const header = "satellite,start_utc,duration_s,sun_elevation_deg,look_angle_deg,overlap_percent,synthetic_cloud_percent,confidence\n";
        const body = rows
          .map(
            (row) =>
              `${satellite.name},${new Date(row.start).toISOString()},${row.duration},${row.sun},${row.look},${row.overlap},${row.cloud},${row.confidence}`,
          )
          .join("\n");
        downloadText(header + body, "orbital-bloom-opportunities.csv", "text/csv");
        notify(rows.length > 0 ? "CSV prepared." : "No passes; header-only CSV prepared.");
      },
    },
    {
      label: "Shareable URL",
      icon: Copy,
      action: async () => {
        const url = createShareableUrl(window.location.href, {
          mode,
          atUtc: new Date(timeMs).toISOString(),
          selectedSatelliteId: satellite.id,
          selectedConstellationId: selectedConstellationA,
          speed,
          follow: followView === "off" ? undefined : followView,
          aoi: toAoiGeometry(aoi),
          cloudLayer: layers.clouds,
          stars: layers.stars,
          orbitLabels: layers.orbitLabels,
        });
        await navigator.clipboard.writeText(url);
        notify("URL copied.");
      },
    },
    {
      label: "Selected object JSON",
      icon: FileJson,
      action: () => {
        downloadText(
          JSON.stringify(
            {
              exportedAt: new Date().toISOString(),
              catalogueDisclosure: "Frozen synthetic catalogue — not a current or real fleet.",
              simulatedAt: new Date(timeMs).toISOString(),
              mode,
              speed,
              followView,
              aoi: toAoiGeometry(aoi),
              satellite,
              method: "satellite.js SGP4 with deterministic Kepler fallback",
            },
            null,
            2,
          ),
          `${satellite.id}.json`,
          "application/json",
        );
        notify("JSON prepared.");
      },
    },
    {
      label: "Ground track SVG",
      icon: ArrowDownToLine,
      action: async () => {
        const { generateGroundTrack, splitGroundTrackAtAntimeridian } = await import(
          "../lib/orbit/groundTrack"
        );
        const halfWindowMs = satellite.periodMinutes * 60_000;
        const track = generateGroundTrack(
          satellite,
          new Date(timeMs - halfWindowMs),
          new Date(timeMs + halfWindowMs),
          { stepSeconds: 45, maximumSamples: 1_000 },
        );
        const polylines = splitGroundTrackAtAntimeridian(track)
          .map((segment) =>
            segment
              .map(
                (point) =>
                  `${(((point.longitudeDeg + 180) / 360) * 960).toFixed(1)},${(((90 - point.latitudeDeg) / 180) * 420).toFixed(1)}`,
              )
              .join(" "),
          )
          .map((points) => `<polyline points="${points}" fill="none" stroke="#4cf4e8" stroke-width="2"/>`)
          .join("");
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="420" viewBox="0 0 960 420"><rect width="960" height="420" fill="#03050a"/><g stroke="#18233a" stroke-width="1">${Array.from({ length: 11 }, (_, i) => `<path d="M${i * 96} 0V420"/>`).join("")}${Array.from({ length: 7 }, (_, i) => `<path d="M0 ${i * 70}H960"/>`).join("")}</g>${polylines}<text x="22" y="34" fill="#f4f6ff" font-family="monospace" font-size="16">${satellite.name} — SYNTHETIC GROUND TRACK</text><text x="22" y="398" fill="#6a7388" font-family="monospace" font-size="11">Frozen synthetic OMM · longitude-aware sampled projection</text></svg>`;
        downloadText(svg, `${satellite.id}-ground-track.svg`, "image/svg+xml");
        notify("SVG prepared.");
      },
    },
    {
      label: "Coverage snapshot",
      icon: ScanLine,
      action: () => exportFrame("orbital-bloom-coverage.png"),
    },
  ];

  return (
    <>
      <InspectorHeader
        title="EXPORT"
        subtitle="LOCAL ONLY"
        onClose={() => useOrbitalStore.getState().setPanel("inspector")}
      />
      <section className="export-list">
        {exports.map(({ label, icon: Icon, action }) => (
          <button type="button" key={label} onClick={() => void action()}>
            <Icon aria-hidden="true" />
            <span>{label}</span>
            <ArrowDownToLine aria-hidden="true" />
          </button>
        ))}
      </section>
      <p className="panel-note">Exports are generated in this browser. No state or imagery is sent to a server.</p>
      <div className="panel-notice" aria-live="polite">
        {notice}
      </div>
    </>
  );
}

function MethodPanel() {
  return (
    <>
      <InspectorHeader
        title="METHOD"
        subtitle="TRANSPARENT APPROXIMATION"
        onClose={() => useOrbitalStore.getState().setPanel("inspector")}
      />
      <section className="method-copy">
        <h3>Frozen synthetic catalogue</h3>
        <p>
          Thirty-six invented objects use structurally valid frozen OMM elements. They are not a current or real fleet.
        </p>
        <h3>Orbit & coordinates</h3>
        <p>
          Positions use satellite.js SGP4 with a deterministic Kepler fallback. Ground tracks are sampled and
          longitude-aware; footprints and opportunities are intentionally approximate.
        </p>
        <h3>Sun & Moon</h3>
        <p>Astronomy Engine supplies local celestial vectors. Clouds are a static NASA composite used as a synthetic demo layer.</p>
        <h3>Earth imagery</h3>
        <p>
          NASA Earth Observatory / NASA GSFC Blue Marble and Black Marble. No NASA endorsement implied.
        </p>
      </section>
      <button
        type="button"
        className="wide-instrument-action"
        onClick={() => useOrbitalStore.getState().setPanel("shortcuts")}
      >
        Keyboard shortcuts <ChevronRight aria-hidden="true" />
      </button>
    </>
  );
}

function ShortcutsPanel() {
  const shortcuts = [
    ["Space", "Play / pause"],
    ["F", "Follow / exit"],
    ["A", "Define AOI"],
    ["S", "Sunlight Lab"],
    ["C", "Coverage Bloom"],
    ["R", "Reset view"],
    ["Shift + R", "Reset all local state"],
    ["[  /  ]", "Previous / next satellite"],
    ["1 / 2 / 3", "Overview / AOI / Sunlight"],
    ["M", "Methodology"],
    ["P", "Performance"],
    ["?", "Keyboard shortcuts"],
    ["Esc", "Close / exit choreography"],
  ];

  return (
    <>
      <InspectorHeader
        title="SHORTCUTS"
        subtitle="KEYBOARD"
        onClose={() => useOrbitalStore.getState().setPanel("method")}
      />
      <section className="shortcut-list">
        {shortcuts.map(([keys, label]) => (
          <div key={keys}>
            <kbd>{keys}</kbd>
            <span>{label}</span>
          </div>
        ))}
      </section>
    </>
  );
}

function DataPanel() {
  return (
    <>
      <InspectorHeader
        title="DATA TABLE"
        subtitle="ACCESSIBLE VIEW"
        onClose={() => useOrbitalStore.getState().setPanel("inspector")}
      />
      <div className="data-table-scroll" tabIndex={0}>
        <table>
          <caption>Frozen synthetic satellite catalogue</caption>
          <thead>
            <tr>
              <th>Name</th>
              <th>Sensor</th>
              <th>Orbit</th>
              <th>Altitude</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {syntheticCatalogue.map((satellite) => (
              <tr key={satellite.id}>
                <th scope="row">
                  <button type="button" onClick={() => useOrbitalStore.getState().selectSatellite(satellite.id)}>
                    {satellite.name}
                  </button>
                </th>
                <td>{satellite.sensorType}</td>
                <td>{satellite.orbitClass}</td>
                <td>{satellite.altitudeKm.toLocaleString()} km</td>
                <td>{satellite.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function InspectorPanel() {
  const mode = useOrbitalStore((state) => state.mode);
  const panel = useOrbitalStore((state) => state.panel);
  const setPanel = useOrbitalStore((state) => state.setPanel);
  const sheetViewport = useSheetViewport();
  const [expanded, setExpanded] = useState(false);
  const handleRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const previouslyExpanded = useRef(false);
  const panelClosed = panel === "none" && mode !== "coverage";

  useEffect(() => {
    if (panel === "none") setExpanded(false);
    else if (panel !== "inspector") setExpanded(true);
  }, [panel]);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && expanded) setExpanded(false);
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [expanded]);

  useEffect(() => {
    if (expanded && !previouslyExpanded.current) {
      window.requestAnimationFrame(() => {
        contentRef.current?.querySelector<HTMLElement>("button, input, select, [tabindex='0']")?.focus();
      });
    } else if (!expanded && previouslyExpanded.current) {
      handleRef.current?.focus();
    }
    previouslyExpanded.current = expanded;
  }, [expanded]);

  const content = (() => {
    if (mode === "coverage") return <CoverageInspector />;
    if (panel === "none") return null;
    if (panel === "layers") return <LayersPanel />;
    if (panel === "performance") return <PerformancePanel />;
    if (panel === "exports") return <ExportPanel />;
    if (panel === "method") return <MethodPanel />;
    if (panel === "shortcuts") return <ShortcutsPanel />;
    if (panel === "data") return <DataPanel />;
    if (mode === "aoi") return <AoiInspector />;
    if (mode === "sunlight") return <SunlightInspector />;
    return <SatelliteInspector />;
  })();

  return (
    <aside
      className={`context-inspector ${expanded ? "is-mobile-expanded" : ""} ${panelClosed ? "is-panel-closed" : ""}`}
      aria-label="Context inspector"
      role={sheetViewport && expanded ? "dialog" : undefined}
      aria-modal={(sheetViewport && expanded) || undefined}
      data-panel={panel}
    >
      <button
        ref={handleRef}
        type="button"
        className="mobile-inspector-handle"
        aria-expanded={expanded}
        onClick={() => {
          if (panelClosed) {
            setPanel("inspector");
            setExpanded(true);
          } else {
            setExpanded((value) => !value);
          }
        }}
      >
        <span>Inspect</span>
        {expanded ? <Minus aria-hidden="true" /> : <Plus aria-hidden="true" />}
      </button>
      <div ref={contentRef} className="context-inspector__content">{content}</div>
      <button type="button" className="mobile-sheet-reset" onClick={() => setExpanded(false)}>
        <RotateCcw aria-hidden="true" /> Return to globe
      </button>
    </aside>
  );
}
