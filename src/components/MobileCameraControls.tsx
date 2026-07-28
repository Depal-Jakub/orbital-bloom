import { LocateFixed, Minus, Plus } from "lucide-react";

const command = (detail: "zoom-in" | "zoom-out" | "reset") =>
  window.dispatchEvent(new CustomEvent("orbital-camera", { detail }));

export function MobileCameraControls() {
  return (
    <div className="mobile-camera-controls" aria-label="Camera controls">
      <button type="button" aria-label="Zoom in" onClick={() => command("zoom-in")}>
        <Plus aria-hidden="true" />
      </button>
      <button type="button" aria-label="Zoom out" onClick={() => command("zoom-out")}>
        <Minus aria-hidden="true" />
      </button>
      <button type="button" aria-label="Restore globe orientation" onClick={() => command("reset")}>
        <LocateFixed aria-hidden="true" />
      </button>
    </div>
  );
}
