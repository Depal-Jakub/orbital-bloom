import {
  Aperture,
  BookOpen,
  BoxSelect,
  CircleDotDashed,
  Database,
  Download,
  Layers3,
  Orbit,
  Sun,
} from "lucide-react";
import { useOrbitalStore } from "../state/useOrbitalStore";

export function ToolRail() {
  const mode = useOrbitalStore((state) => state.mode);
  const panel = useOrbitalStore((state) => state.panel);
  const setMode = useOrbitalStore((state) => state.setMode);
  const setPanel = useOrbitalStore((state) => state.setPanel);
  const beginAoi = useOrbitalStore((state) => state.beginAoi);

  return (
    <nav className="tool-rail" aria-label="Orbital instruments">
      <button
        type="button"
        className={mode === "overview" ? "is-active" : ""}
        onClick={() => setMode("overview")}
        aria-label="Overview"
      >
        <Orbit aria-hidden="true" />
      </button>
      <button
        type="button"
        className={mode === "aoi" ? "is-active" : ""}
        onClick={() => beginAoi()}
        aria-label="Define area of interest"
      >
        <BoxSelect aria-hidden="true" />
      </button>
      <button
        type="button"
        className={mode === "coverage" ? "is-active" : ""}
        onClick={() => setMode("coverage")}
        aria-label="Coverage Bloom"
      >
        <Aperture aria-hidden="true" />
      </button>
      <button
        type="button"
        className={mode === "sunlight" ? "is-active" : ""}
        onClick={() => setMode("sunlight")}
        aria-label="Sunlight Lab"
      >
        <Sun aria-hidden="true" />
      </button>
      <span className="tool-rail__rule" />
      <button
        type="button"
        className={panel === "layers" ? "is-active" : ""}
        onClick={() => setPanel("layers")}
        aria-label="Scene layers"
      >
        <Layers3 aria-hidden="true" />
      </button>
      <button
        type="button"
        className={panel === "data" ? "is-active" : ""}
        onClick={() => setPanel("data")}
        aria-label="Accessible data table"
      >
        <Database aria-hidden="true" />
      </button>
      <button
        type="button"
        className={panel === "exports" ? "is-active" : ""}
        onClick={() => setPanel("exports")}
        aria-label="Export"
      >
        <Download aria-hidden="true" />
      </button>
      <button
        type="button"
        className={panel === "method" ? "is-active" : ""}
        onClick={() => setPanel("method")}
        aria-label="Methodology and credits"
      >
        <BookOpen aria-hidden="true" />
      </button>
      <span className="tool-rail__mark" aria-hidden="true">
        <CircleDotDashed />
      </span>
    </nav>
  );
}
