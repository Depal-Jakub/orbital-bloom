import type { AoiGeometry } from "./orbit/types";
import type { AoiState } from "../state/useOrbitalStore";

export function toAoiGeometry(aoi: AoiState | null): AoiGeometry {
  if (!aoi) {
    return {
      type: "circle",
      center: { latitudeDeg: 52.2, longitudeDeg: 13.4 },
      radiusKm: 420,
    };
  }
  const [longitudeDeg, latitudeDeg] = aoi.center;
  if (aoi.shape === "point") {
    return { type: "point", latitudeDeg, longitudeDeg };
  }
  if (aoi.shape === "rectangle") {
    const latitudeRadiusDeg = aoi.radiusKm / 111;
    const longitudeRadiusDeg =
      latitudeRadiusDeg / Math.max(0.25, Math.cos((latitudeDeg * Math.PI) / 180));
    return {
      type: "rectangle",
      westDeg: longitudeDeg - longitudeRadiusDeg,
      southDeg: Math.max(-90, latitudeDeg - latitudeRadiusDeg),
      eastDeg: longitudeDeg + longitudeRadiusDeg,
      northDeg: Math.min(90, latitudeDeg + latitudeRadiusDeg),
    };
  }
  if (aoi.shape === "polygon" && aoi.vertices.length >= 3) {
    return {
      type: "polygon",
      vertices: aoi.vertices.map(([longitude, latitude]) => ({
        latitudeDeg: latitude,
        longitudeDeg: longitude,
      })),
    };
  }
  return {
    type: "circle",
    center: { latitudeDeg, longitudeDeg },
    radiusKm: aoi.radiusKm,
  };
}
