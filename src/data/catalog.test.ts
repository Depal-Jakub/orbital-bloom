import { describe, expect, it } from "vitest";

import {
  FROZEN_CATALOGUE_EPOCH,
  constellations,
  getConstellationSatellites,
  getSatelliteById,
  syntheticCatalogue,
} from "./catalog";
import { validateCatalogue } from "../lib/orbit/validation";

describe("frozen synthetic catalogue", () => {
  it("contains exactly 36 objects in six six-member constellations", () => {
    expect(syntheticCatalogue).toHaveLength(36);
    expect(constellations).toHaveLength(6);
    for (const constellation of constellations) {
      expect(getConstellationSatellites(constellation.id)).toHaveLength(
        6,
      );
      expect(constellation.satelliteIds).toHaveLength(6);
    }
  });

  it("keeps the hero object and all requested categories stable", () => {
    expect(syntheticCatalogue[0]).toMatchObject({
      id: "iris-07",
      name: "IRIS-07",
      sensorType: "optical",
      orbitClass: "sun-synchronous",
    });
    expect(getSatelliteById("iris-07")).toBe(syntheticCatalogue[0]);
    expect(
      new Set(
        syntheticCatalogue.map((satellite) => satellite.sensorType),
      ),
    ).toEqual(
      new Set([
        "optical",
        "sar",
        "thermal",
        "hyperspectral",
        "weather",
        "ocean",
        "communications",
      ]),
    );
    expect(
      new Set(
        syntheticCatalogue.map((satellite) => satellite.orbitClass),
      ),
    ).toEqual(
      new Set([
        "sun-synchronous",
        "polar",
        "mid-inclination",
        "equatorial",
        "highly-elliptical",
        "geostationary",
      ]),
    );
  });

  it("uses one fixed valid OMM epoch and freezes nested records", () => {
    expect(
      syntheticCatalogue.every(
        (satellite) =>
          satellite.omm.EPOCH === FROZEN_CATALOGUE_EPOCH,
      ),
    ).toBe(true);
    expect(Object.isFrozen(syntheticCatalogue)).toBe(true);
    expect(Object.isFrozen(constellations)).toBe(true);
    for (const satellite of syntheticCatalogue) {
      expect(Object.isFrozen(satellite)).toBe(true);
      expect(Object.isFrozen(satellite.omm)).toBe(true);
    }
  });

  it("passes structural and physical-range validation", () => {
    expect(
      validateCatalogue(syntheticCatalogue, constellations),
    ).toEqual([]);
  });
});
