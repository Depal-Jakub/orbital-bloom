import { Expand, Gauge, Settings2 } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { formatUtc } from "../lib/format";
import { type SceneMode, useOrbitalStore } from "../state/useOrbitalStore";

const modes: Array<{ id: SceneMode; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "aoi", label: "AOI" },
  { id: "sunlight", label: "Sunlight" },
];

const toggleFullscreen = async () => {
  if (document.fullscreenElement) {
    await document.exitFullscreen();
  } else {
    await document.documentElement.requestFullscreen();
  }
};

export function TopBar() {
  const simulatedTimeMs = useOrbitalStore((state) => state.simulatedTimeMs);
  const mode = useOrbitalStore((state) => state.mode);
  const setMode = useOrbitalStore((state) => state.setMode);
  const setPanel = useOrbitalStore((state) => state.setPanel);

  return (
    <>
      <header className="top-bar">
        <div className="top-bar__brand">
          <BrandMark />
          <span className="frozen-label">
            <i aria-hidden="true" />
            Frozen synthetic catalogue
          </span>
        </div>
        <time className="utc-clock" dateTime={new Date(simulatedTimeMs).toISOString()}>
          <span className="utc-full">{formatUtc(simulatedTimeMs)}</span>
          <span className="utc-compact">UTC {formatUtc(simulatedTimeMs, true)}</span>
        </time>
        <nav className="mode-switch" aria-label="Scene mode">
          {modes.map((item) => (
            <button
              type="button"
              key={item.id}
              className={mode === item.id ? "is-active" : ""}
              aria-pressed={mode === item.id}
              onClick={() => setMode(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="top-actions">
          <button type="button" aria-label="Open performance panel" onClick={() => setPanel("performance")}>
            <Gauge aria-hidden="true" />
          </button>
          <button type="button" aria-label="Enter fullscreen" onClick={() => void toggleFullscreen()}>
            <Expand aria-hidden="true" />
          </button>
          <button type="button" aria-label="Open settings and layers" onClick={() => setPanel("layers")}>
            <Settings2 aria-hidden="true" />
          </button>
        </div>
      </header>
      <nav className="mobile-mode-switch" aria-label="Scene mode">
        {modes.map((item) => (
          <button
            type="button"
            key={item.id}
            className={mode === item.id ? "is-active" : ""}
            aria-pressed={mode === item.id}
            onClick={() => setMode(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </>
  );
}
