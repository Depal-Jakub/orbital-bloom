import { LocateFixed, Rows3 } from "lucide-react";
import { syntheticCatalogue } from "../data/catalog";
import { useOrbitalStore } from "../state/useOrbitalStore";
import { SatelliteGlyph } from "./SatelliteGlyph";

const sensorLabel = (sensor: string) =>
  sensor === "communications" ? "COMMS" : sensor === "hyperspectral" ? "HYPERSPECTRAL" : sensor.toUpperCase();

export function SatelliteRail() {
  const selectedId = useOrbitalStore((state) => state.selectedId);
  const selectSatellite = useOrbitalStore((state) => state.selectSatellite);
  const followView = useOrbitalStore((state) => state.followView);
  const setFollowView = useOrbitalStore((state) => state.setFollowView);

  return (
    <aside className="satellite-rail" aria-label="Synthetic satellite catalogue">
      <div className="satellite-rail__heading">
        <span>Satellites</span>
        <Rows3 aria-hidden="true" />
      </div>
      <div className="satellite-list" role="listbox" aria-label="Select a synthetic satellite">
        {syntheticCatalogue.map((satellite, index) => {
          const selected = satellite.id === selectedId;
          return (
            <button
              type="button"
              role="option"
              aria-selected={selected}
              key={satellite.id}
              className={`satellite-option ${selected ? "is-selected" : ""}`}
              onClick={() => selectSatellite(satellite.id)}
            >
              <SatelliteGlyph />
              <span>
                <strong>{satellite.name}</strong>
                <small>{sensorLabel(satellite.sensorType)}</small>
              </span>
              {selected && <i aria-hidden="true" />}
              <em>{String(index + 1).padStart(2, "0")}</em>
            </button>
          );
        })}
      </div>
      <button
        type="button"
        className={`follow-button ${followView !== "off" ? "is-active" : ""}`}
        onClick={() => setFollowView(followView === "off" ? "orbit" : "off")}
      >
        {followView === "off" ? "Follow" : "Exit follow"}
        <LocateFixed aria-hidden="true" />
      </button>
    </aside>
  );
}
