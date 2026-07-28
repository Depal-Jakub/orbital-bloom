import { useEffect } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, X } from "lucide-react";
import { useOrbitalStore } from "../state/useOrbitalStore";

const scenes = [
  {
    name: "THE POLAR ARC",
    note: "A near-polar synthetic orbit reveals the planet as a moving reference frame.",
    mode: "overview" as const,
  },
  {
    name: "CROSSING LIGHT",
    note: "The selected object moves from darkness through the solar terminator.",
    mode: "sunlight" as const,
  },
  {
    name: "A PLACE ON EARTH",
    note: "An area of interest turns geometry into a sequence of opportunity windows.",
    mode: "aoi" as const,
  },
  {
    name: "TWO EYES",
    note: "Different synthetic sensors see different swaths, angles and lighting conditions.",
    mode: "overview" as const,
  },
  {
    name: "COVERAGE BLOOM",
    note: "Repeated approximate visits accumulate into a surface memory.",
    mode: "coverage" as const,
  },
];

export function Choreography() {
  const step = useOrbitalStore((state) => state.choreographyStep);
  const playing = useOrbitalStore((state) => state.choreographyPlaying);
  const reducedMotion = useOrbitalStore((state) => state.reducedMotion);
  const setPlaying = useOrbitalStore((state) => state.setChoreographyPlaying);
  const setStep = useOrbitalStore((state) => state.setChoreographyStep);
  const setMode = useOrbitalStore((state) => state.setMode);
  const exit = useOrbitalStore((state) => state.exitChoreography);

  useEffect(() => {
    if (step < 0) return;
    setMode(scenes[step].mode);
  }, [setMode, step]);

  useEffect(() => {
    if (!playing || step < 0 || reducedMotion) return;
    const handle = window.setTimeout(() => {
      if (step === scenes.length - 1) {
        exit();
      } else {
        setStep(step + 1);
      }
    }, 7_000);
    return () => window.clearTimeout(handle);
  }, [exit, playing, reducedMotion, setStep, step]);

  if (step < 0) return null;

  return (
    <aside className="choreography-overlay" aria-label="Constellation choreography" aria-live="polite">
      <div className="choreography-index">
        <span>{String(step + 1).padStart(2, "0")}</span>
        <i />
        <span>{String(scenes.length).padStart(2, "0")}</span>
      </div>
      <div className="choreography-copy">
        <strong>{scenes[step].name}</strong>
        <p>{scenes[step].note}</p>
      </div>
      <div className="choreography-controls">
        <button type="button" aria-label="Previous scene" disabled={step === 0} onClick={() => setStep(step - 1)}>
          <ChevronLeft aria-hidden="true" />
        </button>
        <button type="button" aria-label={playing ? "Pause choreography" : "Play choreography"} onClick={() => setPlaying(!playing)}>
          {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
        </button>
        <button
          type="button"
          aria-label={step === scenes.length - 1 ? "Replay choreography" : "Next scene"}
          onClick={() => (step === scenes.length - 1 ? setStep(0) : setStep(step + 1))}
        >
          {step === scenes.length - 1 ? <RotateCcw aria-hidden="true" /> : <ChevronRight aria-hidden="true" />}
        </button>
        <button type="button" aria-label="Exit choreography" onClick={exit}>
          <X aria-hidden="true" />
        </button>
      </div>
      <div className="choreography-progress" aria-hidden="true">
        {scenes.map((scene, index) => (
          <i key={scene.name} className={index <= step ? "is-complete" : ""} />
        ))}
      </div>
    </aside>
  );
}
