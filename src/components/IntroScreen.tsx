import { motion } from "motion/react";
import { ArrowRight, Crosshair } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { useOrbitalStore } from "../state/useOrbitalStore";

export function IntroScreen() {
  const enter = useOrbitalStore((state) => state.enter);
  const reducedMotion = useOrbitalStore((state) => state.reducedMotion);

  return (
    <main className="intro-screen" aria-labelledby="intro-title">
      <div className="intro-plate" role="img" aria-label="Earth partially in shadow with one synthetic orbit" />
      <div className="intro-vignette" />
      <header className="intro-header">
        <BrandMark />
        <button className="text-action" type="button" onClick={enter}>
          Explore <ArrowRight aria-hidden="true" />
        </button>
      </header>

      <motion.section
        className="intro-copy"
        initial={reducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      >
        <h1 id="intro-title">ORBITAL BLOOM</h1>
        <span className="intro-rule" aria-hidden="true" />
        <p>Thirty-six synthetic eyes around Earth</p>
        <button className="primary-instrument" type="button" onClick={enter} autoFocus>
          <Crosshair aria-hidden="true" />
          Enter orbit
        </button>
        <button className="intro-explore" type="button" onClick={enter}>
          Explore
        </button>
      </motion.section>

      <footer className="intro-footer">
        <span className="catalogue-status">
          <span className="catalogue-spinner" aria-hidden="true" />
          Frozen synthetic catalogue
        </span>
        <span className="intro-timeline" aria-hidden="true">
          <i />
        </span>
        <span className="mono">LOCAL / NO LIVE FEED</span>
      </footer>
    </main>
  );
}
