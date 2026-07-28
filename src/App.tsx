import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { IntroScreen } from "./components/IntroScreen";
import { SceneBoundary } from "./components/SceneBoundary";
import { SceneLoader } from "./components/SceneLoader";
import { StaticFallback } from "./components/StaticFallback";
import { TopBar } from "./components/TopBar";
import { ToolRail } from "./components/ToolRail";
import { SatelliteRail } from "./components/SatelliteRail";
import { InspectorPanel } from "./components/InspectorPanel";
import { OrbitalTimeline } from "./components/OrbitalTimeline";
import { MobileCameraControls } from "./components/MobileCameraControls";
import { Choreography } from "./components/Choreography";
import { constellations, syntheticCatalogue } from "./data/catalog";
import {
  greatCircleDistanceKm,
  shortestLongitudeDelta,
  wrapLongitude,
} from "./lib/orbit/geo";
import { parseOrbitalUrlState } from "./lib/orbit/urlState";
import { formatUtc } from "./lib/format";
import { useOrbitalStore } from "./state/useOrbitalStore";

const EarthStage = lazy(() => import("./scene/EarthStage"));

const supportsWebGl = () => {
  if (new URLSearchParams(window.location.search).get("renderer") === "static") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2"));
  } catch {
    return false;
  }
};

function restoreUrlState() {
  const parsed = parseOrbitalUrlState(window.location.search);
  const store = useOrbitalStore.getState();
  if (parsed.mode) store.setMode(parsed.mode);
  if (parsed.atUtc) store.setTime(new Date(parsed.atUtc).getTime());
  if (parsed.selectedSatelliteId && syntheticCatalogue.some((item) => item.id === parsed.selectedSatelliteId)) {
    store.selectSatellite(parsed.selectedSatelliteId);
  }
  if (parsed.speed) store.setSpeed(parsed.speed);
  if (parsed.follow) store.setFollowView(parsed.follow);
  if (
    parsed.selectedConstellationId &&
    constellations.some((constellation) => constellation.id === parsed.selectedConstellationId)
  ) {
    store.setConstellation("a", parsed.selectedConstellationId);
  }
  if (parsed.cloudLayer !== undefined && parsed.cloudLayer !== store.layers.clouds) store.toggleLayer("clouds");
  if (parsed.stars !== undefined && parsed.stars !== store.layers.stars) store.toggleLayer("stars");
  if (parsed.orbitLabels !== undefined && parsed.orbitLabels !== store.layers.orbitLabels) {
    store.toggleLayer("orbitLabels");
  }
  if (parsed.aoi) {
    if (parsed.aoi.type === "circle") {
      store.setAoi({
        shape: "circle",
        center: [parsed.aoi.center.longitudeDeg, parsed.aoi.center.latitudeDeg],
        radiusKm: parsed.aoi.radiusKm,
        vertices: [],
        committed: true,
      });
    } else if (parsed.aoi.type === "point") {
      store.setAoi({
        shape: "point",
        center: [parsed.aoi.longitudeDeg, parsed.aoi.latitudeDeg],
        radiusKm: 18,
        vertices: [],
        committed: true,
      });
    } else if (parsed.aoi.type === "rectangle") {
      const longitudeSpan = shortestLongitudeDelta(parsed.aoi.westDeg, parsed.aoi.eastDeg);
      const latitudeDeg = (parsed.aoi.southDeg + parsed.aoi.northDeg) / 2;
      const longitudeDeg = wrapLongitude(parsed.aoi.westDeg + longitudeSpan / 2);
      store.setAoi({
        shape: "rectangle",
        center: [longitudeDeg, latitudeDeg],
        radiusKm: Math.max(
          18,
          Math.hypot(
            ((parsed.aoi.northDeg - parsed.aoi.southDeg) * 111) / 2,
            (longitudeSpan * 111 * Math.cos((latitudeDeg * Math.PI) / 180)) / 2,
          ),
        ),
        vertices: [],
        committed: true,
      });
    } else if (parsed.aoi.type === "polygon") {
      const vertices = parsed.aoi.vertices.map(
        (vertex) => [vertex.longitudeDeg, vertex.latitudeDeg] as [number, number],
      );
      const latitudeDeg =
        parsed.aoi.vertices.reduce((sum, vertex) => sum + vertex.latitudeDeg, 0) /
        parsed.aoi.vertices.length;
      const longitudeDeg = wrapLongitude(
        (Math.atan2(
          parsed.aoi.vertices.reduce(
            (sum, vertex) => sum + Math.sin((vertex.longitudeDeg * Math.PI) / 180),
            0,
          ),
          parsed.aoi.vertices.reduce(
            (sum, vertex) => sum + Math.cos((vertex.longitudeDeg * Math.PI) / 180),
            0,
          ),
        ) *
          180) /
          Math.PI,
      );
      store.setAoi({
        shape: "polygon",
        center: [longitudeDeg, latitudeDeg],
        radiusKm: Math.max(
          18,
          ...parsed.aoi.vertices.map((vertex) =>
            greatCircleDistanceKm(
              { latitudeDeg, longitudeDeg },
              {
                latitudeDeg: vertex.latitudeDeg,
                longitudeDeg: vertex.longitudeDeg,
              },
            ),
          ),
        ),
        vertices,
        committed: true,
      });
    }
  }
  if (Object.keys(parsed).length > 0) store.enter();
}

function useGlobalInteractionModel() {
  const activeTimeout = useRef<number | undefined>(undefined);
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    const markActive = () => {
      setIdle(false);
      window.clearTimeout(activeTimeout.current);
      activeTimeout.current = window.setTimeout(() => setIdle(true), 8_000);
    };
    const events = ["pointermove", "pointerdown", "keydown", "focusin"] as const;
    events.forEach((eventName) => window.addEventListener(eventName, markActive, { passive: true }));
    markActive();
    return () => {
      events.forEach((eventName) => window.removeEventListener(eventName, markActive));
      window.clearTimeout(activeTimeout.current);
    };
  }, []);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.matches("input, select, textarea") && event.key !== "Escape") return;
      const store = useOrbitalStore.getState();
      const selectedIndex = syntheticCatalogue.findIndex((item) => item.id === store.selectedId);
      switch (event.key) {
        case " ":
          event.preventDefault();
          store.togglePlaying();
          break;
        case "f":
        case "F":
          store.setFollowView(store.followView === "off" ? "orbit" : "off");
          break;
        case "a":
        case "A":
          store.beginAoi();
          break;
        case "s":
        case "S":
          store.setMode("sunlight");
          break;
        case "c":
        case "C":
          store.setMode("coverage");
          break;
        case "r":
          if (event.shiftKey) {
            if (window.confirm("Reset all local ORBITAL BLOOM settings and the current scene?")) {
              store.resetAll();
            }
          }
          else store.resetView();
          break;
        case "[":
          store.selectSatellite(
            syntheticCatalogue[(selectedIndex - 1 + syntheticCatalogue.length) % syntheticCatalogue.length].id,
          );
          break;
        case "]":
          store.selectSatellite(syntheticCatalogue[(selectedIndex + 1) % syntheticCatalogue.length].id);
          break;
        case "1":
          store.setMode("overview");
          break;
        case "2":
          store.setMode("aoi");
          break;
        case "3":
          store.setMode("sunlight");
          break;
        case "m":
        case "M":
          store.setPanel("method");
          break;
        case "p":
        case "P":
          store.setPanel("performance");
          break;
        case "?":
          store.setPanel("shortcuts");
          break;
        case "Escape":
        case "x":
        case "X":
          if (store.choreographyStep >= 0) store.exitChoreography();
          else {
            store.setFollowView("off");
            store.setMode("overview");
            store.setPanel("inspector");
          }
          break;
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  return idle;
}

function SimulationAnnouncer() {
  const playing = useOrbitalStore((state) => state.playing);
  const speed = useOrbitalStore((state) => state.speed);
  const mode = useOrbitalStore((state) => state.mode);
  const selectedId = useOrbitalStore((state) => state.selectedId);
  const selected = syntheticCatalogue.find((item) => item.id === selectedId) ?? syntheticCatalogue[0];
  return (
    <div className="simulation-live-region" aria-live="polite" aria-atomic="true">
      Simulation {playing ? "playing" : "paused"} at {speed} times speed. {selected.name} selected. {mode} mode.
    </div>
  );
}

function TheatreShell() {
  const sceneReady = useOrbitalStore((state) => state.sceneReady);
  const simulatedTimeMs = useOrbitalStore((state) => state.simulatedTimeMs);
  const selectedId = useOrbitalStore((state) => state.selectedId);
  const mode = useOrbitalStore((state) => state.mode);
  const idle = useGlobalInteractionModel();
  const hasWebGl = useMemo(supportsWebGl, []);
  const selected = syntheticCatalogue.find((item) => item.id === selectedId) ?? syntheticCatalogue[0];

  return (
    <main className={`theatre-shell ${idle ? "is-idle" : ""}`}>
      <a className="skip-link" href="#data-view">
        Skip globe and open data view
      </a>
      <SceneBoundary>
        {hasWebGl ? (
          <Suspense fallback={null}>
            <EarthStage />
          </Suspense>
        ) : (
          <StaticFallback />
        )}
      </SceneBoundary>
      {hasWebGl && !sceneReady && <SceneLoader />}

      <div className="instrument-chrome">
        <TopBar />
        <ToolRail />
        <SatelliteRail />
        <InspectorPanel />
        <MobileCameraControls />
        <OrbitalTimeline />
      </div>

      <Choreography />

      <section id="data-view" className="accessible-scene-description" tabIndex={-1}>
        <h2>Current orbital view</h2>
        <p>
          {selected.name}, a synthetic {selected.sensorType} object, is selected in {mode} mode at{" "}
          {formatUtc(simulatedTimeMs)}. The globe shows a local NASA Earth texture, approximate orbit and ground
          track, and a demonstrative sensor footprint.
        </p>
        <button type="button" onClick={() => useOrbitalStore.getState().setPanel("data")}>
          Open synthetic catalogue table
        </button>
      </section>

      <SimulationAnnouncer />
    </main>
  );
}

export function App() {
  const entered = useOrbitalStore((state) => state.entered);
  const tick = useOrbitalStore((state) => state.tick);
  const setReducedMotion = useOrbitalStore((state) => state.setReducedMotion);

  useEffect(() => {
    restoreUrlState();
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [setReducedMotion]);

  useEffect(() => {
    if (!entered) return;
    let previous = performance.now();
    const handle = window.setInterval(() => {
      const now = performance.now();
      const delta = Math.min(100, now - previous);
      previous = now;
      if (!document.hidden) tick(delta);
    }, 50);
    return () => window.clearInterval(handle);
  }, [entered, tick]);

  return entered ? <TheatreShell /> : <IntroScreen />;
}
