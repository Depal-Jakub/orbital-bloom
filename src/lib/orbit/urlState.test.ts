import { describe, expect, it } from "vitest";

import {
  createShareableUrl,
  parseOrbitalUrlState,
  serializeOrbitalUrlState,
} from "./urlState";
import type { OrbitalUrlState } from "./types";

describe("shareable orbital URL state", () => {
  it("round-trips supported state deterministically", () => {
    const state: OrbitalUrlState = {
      mode: "aoi",
      atUtc: "2026-01-15T12:34:56Z",
      selectedSatelliteId: "iris-07",
      selectedConstellationId: "aurora-lens",
      speed: 600,
      follow: "nadir",
      aoi: {
        type: "polygon",
        vertices: [
          { latitudeDeg: 50, longitudeDeg: 20 },
          { latitudeDeg: 51, longitudeDeg: 20 },
          { latitudeDeg: 50.5, longitudeDeg: 21 },
        ],
      },
      cloudLayer: true,
      stars: false,
      orbitLabels: true,
    };
    const query = serializeOrbitalUrlState(state);
    expect(query.startsWith("?v=1&m=aoi")).toBe(true);
    expect(parseOrbitalUrlState(query)).toEqual({
      ...state,
      atUtc: "2026-01-15T12:34:56.000Z",
    });
  });

  it("ignores malformed or unsupported fields", () => {
    expect(
      parseOrbitalUrlState(
        "?v=1&m=marketplace&spd=42&sat=%20bad&a=broken&cl=2",
      ),
    ).toEqual({});
    expect(parseOrbitalUrlState("?v=9&m=aoi")).toEqual({});
  });

  it("creates a URL while preserving a fragment", () => {
    expect(
      createShareableUrl(
        "https://example.test/orbit?old=1#scene",
        {
          selectedSatelliteId: "iris-07",
        },
      ),
    ).toBe(
      "https://example.test/orbit?v=1&sat=iris-07#scene",
    );
  });
});
