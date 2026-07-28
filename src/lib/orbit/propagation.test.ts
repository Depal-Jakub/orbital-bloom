import { describe, expect, it } from "vitest";

import { syntheticCatalogue } from "../../data/catalog";
import {
  propagateKepler,
  propagateOmm,
  propagateSatellite,
} from "./propagation";

function magnitude(vector: {
  x: number;
  y: number;
  z: number;
}): number {
  return Math.hypot(vector.x, vector.y, vector.z);
}

describe("orbital propagation", () => {
  const hero = syntheticCatalogue[0];
  const epoch = new Date(hero.omm.EPOCH);

  it("provides a deterministic named two-body Kepler approximation", () => {
    const first = propagateKepler(hero.omm, epoch);
    const second = propagateKepler(hero.omm, epoch);
    expect(first).toEqual(second);
    expect(first.method).toBe("deterministic-kepler");
    expect(magnitude(first.eciPositionKm)).toBeGreaterThan(6_800);
    expect(magnitude(first.eciPositionKm)).toBeLessThan(7_100);
    expect(magnitude(first.eciVelocityKmS)).toBeGreaterThan(7);
    expect(magnitude(first.eciVelocityKmS)).toBeLessThan(8);
  });

  it("propagates structurally valid OMM through satellite.js SGP4", () => {
    const state = propagateOmm(
      hero.omm,
      new Date(epoch.getTime() + 10 * 60_000),
    );
    expect(state.method).toBe("satellite.js-sgp4");
    expect(Object.values(state.eciPositionKm).every(Number.isFinite)).toBe(
      true,
    );
    expect(magnitude(state.eciPositionKm)).toBeGreaterThan(6_700);
  });

  it("keeps every frozen OMM propagatable at its shared epoch", () => {
    for (const satellite of syntheticCatalogue) {
      const state = propagateSatellite(
        satellite,
        epoch,
        "satellite.js-sgp4",
      );
      expect(state.method).toBe("satellite.js-sgp4");
      expect(
        Object.values(state.eciPositionKm).every(Number.isFinite),
      ).toBe(true);
    }
  });

  it("moves over time while preserving a plausible orbital radius", () => {
    const first = propagateSatellite(
      hero,
      epoch,
      "deterministic-kepler",
    );
    const later = propagateSatellite(
      hero,
      new Date(epoch.getTime() + 15 * 60_000),
      "deterministic-kepler",
    );
    expect(later.eciPositionKm).not.toEqual(first.eciPositionKm);
    expect(
      Math.abs(
        magnitude(later.eciPositionKm) -
          magnitude(first.eciPositionKm),
      ),
    ).toBeLessThan(30);
  });
});
