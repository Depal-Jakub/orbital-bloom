import { useEffect, useMemo, useRef, useState } from "react";
import { FastForward, Pause, Play, Sparkles } from "lucide-react";
import { getSatelliteById, syntheticCatalogue } from "../data/catalog";
import { toAoiGeometry } from "../lib/aoi";
import { formatUtc } from "../lib/format";
import { generateIlluminationBands } from "../lib/orbit/illumination";
import {
  createOrbitRequestId,
  runOrbitWorker,
} from "../lib/orbitWorkerClient";
import type { OpportunityWindow } from "../lib/orbit/types";
import { useOrbitalStore } from "../state/useOrbitalStore";

const ranges = [
  { value: 6 as const, label: "6 H" },
  { value: 24 as const, label: "24 H" },
  { value: 72 as const, label: "3 D" },
  { value: 168 as const, label: "7 D" },
];

const speeds = [1, 60, 600, 3600] as const;

export function OrbitalTimeline() {
  const playing = useOrbitalStore((state) => state.playing);
  const togglePlaying = useOrbitalStore((state) => state.togglePlaying);
  const simulatedTimeMs = useOrbitalStore((state) => state.simulatedTimeMs);
  const setTime = useOrbitalStore((state) => state.setTime);
  const speed = useOrbitalStore((state) => state.speed);
  const setSpeed = useOrbitalStore((state) => state.setSpeed);
  const rangeHours = useOrbitalStore((state) => state.rangeHours);
  const setRangeHours = useOrbitalStore((state) => state.setRangeHours);
  const startChoreography = useOrbitalStore((state) => state.startChoreography);
  const selectedId = useOrbitalStore((state) => state.selectedId);
  const aoi = useOrbitalStore((state) => state.aoi);
  const [scrub, setScrub] = useState(50);
  const [opportunities, setOpportunities] = useState<readonly OpportunityWindow[]>([]);
  const scrubOrigin = useRef(simulatedTimeMs);
  const timeBucket = Math.floor(simulatedTimeMs / 3_600_000) * 3_600_000;
  const aoiKey = JSON.stringify(aoi);
  const timelineStart = simulatedTimeMs - (rangeHours * 3_600_000) / 2;
  const timelineDuration = rangeHours * 3_600_000;
  const selectedSatellite = getSatelliteById(selectedId) ?? syntheticCatalogue[0];
  const illuminationBands = useMemo(() => {
    const halfRangeMs = (rangeHours * 3_600_000) / 2;
    const start = new Date(timeBucket - halfRangeMs);
    const end = new Date(timeBucket + halfRangeMs);
    return generateIlluminationBands(selectedSatellite, start, end, {
      stepSeconds: Math.max(30, Math.ceil((rangeHours * 3_600) / 1_200)),
      maximumSamples: 1_300,
      preferredMethod: "satellite.js-sgp4",
    });
  }, [rangeHours, selectedSatellite, timeBucket]);

  useEffect(() => {
    let cancelled = false;
    const halfRangeMs = (rangeHours * 3_600_000) / 2;
    const stepSeconds = Math.min(
      600,
      Math.max(30, Math.round((rangeHours * 3_600) / 2_000)),
    );
    setOpportunities([]);
    void runOrbitWorker({
      type: "opportunities",
      requestId: createOrbitRequestId("timeline"),
      satelliteIds: [selectedSatellite.id],
      aoi: toAoiGeometry(aoi),
      startUtc: new Date(timeBucket - halfRangeMs).toISOString(),
      endUtc: new Date(timeBucket + halfRangeMs).toISOString(),
      stepSeconds,
    })
      .then((response) => {
        if (!cancelled && response.type === "opportunities") {
          setOpportunities(response.windows);
        }
      })
      .catch(() => {
        if (!cancelled) setOpportunities([]);
      });
    return () => {
      cancelled = true;
    };
  }, [aoi, aoiKey, rangeHours, selectedId, selectedSatellite.id, timeBucket]);

  const labelTimes = [-0.5, -0.25, 0, 0.25, 0.5].map(
    (offset) => simulatedTimeMs + offset * rangeHours * 3_600_000,
  );
  const visibleOpportunities = opportunities
    .filter(
      (window) =>
        window.end.getTime() >= timelineStart &&
        window.start.getTime() <= timelineStart + timelineDuration,
    )
    .slice(0, 14);

  const beginScrub = () => {
    scrubOrigin.current = simulatedTimeMs;
    setScrub(50);
  };

  const updateScrub = (value: number) => {
    setScrub(value);
    const offset = ((value - 50) / 100) * rangeHours * 3_600_000;
    setTime(scrubOrigin.current + offset);
  };

  return (
    <section className="orbital-timeline" aria-label="Orbital timeline">
      <div className="timeline-ranges" role="group" aria-label="Timeline range">
        {ranges.map((item) => (
          <button
            type="button"
            key={item.value}
            className={rangeHours === item.value ? "is-active" : ""}
            onClick={() => setRangeHours(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="timeline-instrument">
        <button
          type="button"
          className="play-button"
          aria-label={playing ? "Pause simulation" : "Play simulation"}
          onClick={togglePlaying}
        >
          {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
        </button>
        <div className="speed-stack" role="group" aria-label="Simulation speed">
          {speeds.map((value) => (
            <button
              type="button"
              key={value}
              className={speed === value ? "is-active" : ""}
              aria-pressed={speed === value}
              onClick={() => setSpeed(value)}
            >
              {value}×
            </button>
          ))}
        </div>

        <div className="timeline-track">
          <div className="event-bands" aria-hidden="true">
            {illuminationBands.map((band) => {
              const left =
                ((band.start.getTime() - timelineStart) / timelineDuration) * 100;
              const width =
                ((band.end.getTime() - band.start.getTime()) / timelineDuration) * 100;
              return (
                <span
                  className={`band ${band.state === "sunlit" ? "is-daylight" : "is-eclipse"}`}
                  key={`${band.state}-${band.start.toISOString()}`}
                  style={{
                    left: `${Math.max(0, left)}%`,
                    width: `${Math.max(0.15, width)}%`,
                  }}
                />
              );
            })}
            {visibleOpportunities.map((window) => (
              <span
                className="band is-opportunity"
                key={window.id}
                title={`${window.satelliteName}: ${window.overlapPercent.toFixed(0)}% overlap`}
                style={{
                  left: `${Math.max(0, ((window.start.getTime() - timelineStart) / timelineDuration) * 100)}%`,
                  width: `${Math.max(0.4, (window.durationSeconds * 1_000 * 100) / timelineDuration)}%`,
                }}
              />
            ))}
            {illuminationBands.slice(1).map((band) => (
              <i
                className={`event-tick ${band.state === "sunlit" ? "is-amber" : "is-violet"}`}
                key={`transition-${band.start.toISOString()}`}
                style={{
                  left: `${((band.start.getTime() - timelineStart) / timelineDuration) * 100}%`,
                }}
              />
            ))}
          </div>
          <div className="timeline-ruler" aria-hidden="true" />
          <input
            className="timeline-scrubber"
            type="range"
            min={0}
            max={100}
            step={0.05}
            value={scrub}
            aria-label="Scrub simulation time"
            onPointerDown={beginScrub}
            onChange={(event) => updateScrub(Number(event.target.value))}
            onPointerUp={() => setScrub(50)}
            onKeyUp={() => setScrub(50)}
          />
          <div className="timeline-playhead" aria-hidden="true">
            <i />
          </div>
          <div className="timeline-labels">
            {labelTimes.map((time, index) => (
              <time
                key={`${time}-${index}`}
                className={index === 2 ? "is-current" : ""}
                dateTime={new Date(time).toISOString()}
              >
                {formatUtc(time, true).slice(0, 5)}
              </time>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="mobile-speed"
          onClick={() => {
            const current = speeds.indexOf(speed);
            setSpeed(speeds[(current + 1) % speeds.length]);
          }}
        >
          <FastForward aria-hidden="true" /> {speed}×
        </button>
      </div>

      <div className="timeline-footer">
        <div className="timeline-legend" aria-label="Timeline legend">
          <span><i className="is-daylight" /> Daylight</span>
          <span><i className="is-eclipse" /> Eclipse</span>
          <span><i className="is-opportunity" /> Opportunity</span>
        </div>
        <button type="button" className="choreography-button" onClick={startChoreography}>
          Choreography <Sparkles aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
