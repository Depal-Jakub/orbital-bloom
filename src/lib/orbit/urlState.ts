import type {
  AoiGeometry,
  FollowView,
  OrbitalUrlState,
  TheatreMode,
} from "./types";

const VALID_MODES = new Set<TheatreMode>([
  "overview",
  "aoi",
  "sunlight",
  "coverage",
]);
const VALID_FOLLOW_VIEWS = new Set<FollowView>([
  "orbit",
  "nadir",
  "ground-track",
]);
const VALID_SPEEDS = new Set([0, 1, 60, 600, 3_600]);

function isFiniteLatitude(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= -90 &&
    value <= 90
  );
}

function isFiniteLongitude(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= -180 &&
    value <= 180
  );
}

function isAoiGeometry(value: unknown): value is AoiGeometry {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  if (candidate.type === "point") {
    return (
      isFiniteLatitude(candidate.latitudeDeg) &&
      isFiniteLongitude(candidate.longitudeDeg)
    );
  }
  if (candidate.type === "circle") {
    const center = candidate.center as
      | Record<string, unknown>
      | undefined;
    return (
      !!center &&
      isFiniteLatitude(center.latitudeDeg) &&
      isFiniteLongitude(center.longitudeDeg) &&
      typeof candidate.radiusKm === "number" &&
      Number.isFinite(candidate.radiusKm) &&
      candidate.radiusKm > 0
    );
  }
  if (candidate.type === "rectangle") {
    return (
      isFiniteLongitude(candidate.westDeg) &&
      isFiniteLatitude(candidate.southDeg) &&
      isFiniteLongitude(candidate.eastDeg) &&
      isFiniteLatitude(candidate.northDeg) &&
      candidate.southDeg <= candidate.northDeg
    );
  }
  if (candidate.type === "polygon") {
    const vertices = candidate.vertices;
    return (
      Array.isArray(vertices) &&
      vertices.length >= 3 &&
      vertices.length <= 24 &&
      vertices.every((vertex) => {
        if (!vertex || typeof vertex !== "object") {
          return false;
        }
        const point = vertex as Record<string, unknown>;
        return (
          isFiniteLatitude(point.latitudeDeg) &&
          isFiniteLongitude(point.longitudeDeg)
        );
      })
    );
  }
  return false;
}

function compactAoi(aoi: AoiGeometry): unknown {
  switch (aoi.type) {
    case "point":
      return ["p", aoi.latitudeDeg, aoi.longitudeDeg];
    case "circle":
      return [
        "c",
        aoi.center.latitudeDeg,
        aoi.center.longitudeDeg,
        aoi.radiusKm,
      ];
    case "rectangle":
      return [
        "r",
        aoi.westDeg,
        aoi.southDeg,
        aoi.eastDeg,
        aoi.northDeg,
      ];
    case "polygon":
      return [
        "g",
        ...aoi.vertices.flatMap((vertex) => [
          vertex.latitudeDeg,
          vertex.longitudeDeg,
        ]),
      ];
  }
}

function expandAoi(value: unknown): AoiGeometry | undefined {
  if (!Array.isArray(value) || typeof value[0] !== "string") {
    return undefined;
  }
  let candidate: unknown;
  if (value[0] === "p" && value.length === 3) {
    candidate = {
      type: "point",
      latitudeDeg: value[1],
      longitudeDeg: value[2],
    };
  } else if (value[0] === "c" && value.length === 4) {
    candidate = {
      type: "circle",
      center: {
        latitudeDeg: value[1],
        longitudeDeg: value[2],
      },
      radiusKm: value[3],
    };
  } else if (value[0] === "r" && value.length === 5) {
    candidate = {
      type: "rectangle",
      westDeg: value[1],
      southDeg: value[2],
      eastDeg: value[3],
      northDeg: value[4],
    };
  } else if (
    value[0] === "g" &&
    value.length >= 7 &&
    value.length <= 49 &&
    value.length % 2 === 1
  ) {
    const vertices: {
      latitudeDeg: unknown;
      longitudeDeg: unknown;
    }[] = [];
    for (let index = 1; index < value.length; index += 2) {
      vertices.push({
        latitudeDeg: value[index],
        longitudeDeg: value[index + 1],
      });
    }
    candidate = { type: "polygon", vertices };
  }
  return isAoiGeometry(candidate) ? candidate : undefined;
}

function cleanIdentifier(value: string | null): string | undefined {
  return value && /^[a-z0-9][a-z0-9-]{0,63}$/i.test(value)
    ? value
    : undefined;
}

export function serializeOrbitalUrlState(
  state: OrbitalUrlState,
): string {
  const params = new URLSearchParams();
  params.set("v", "1");
  if (state.mode !== undefined) {
    params.set("m", state.mode);
  }
  if (state.atUtc !== undefined) {
    const at = new Date(state.atUtc);
    if (!Number.isFinite(at.getTime())) {
      throw new RangeError("URL state time must be valid ISO time.");
    }
    params.set("t", at.toISOString());
  }
  if (state.selectedSatelliteId !== undefined) {
    params.set("sat", state.selectedSatelliteId);
  }
  if (state.selectedConstellationId !== undefined) {
    params.set("con", state.selectedConstellationId);
  }
  if (state.speed !== undefined) {
    params.set("spd", String(state.speed));
  }
  if (state.follow !== undefined) {
    params.set("f", state.follow);
  }
  if (state.aoi !== undefined) {
    if (!isAoiGeometry(state.aoi)) {
      throw new RangeError("URL state AOI is invalid.");
    }
    params.set("a", JSON.stringify(compactAoi(state.aoi)));
  }
  if (state.cloudLayer !== undefined) {
    params.set("cl", state.cloudLayer ? "1" : "0");
  }
  if (state.stars !== undefined) {
    params.set("st", state.stars ? "1" : "0");
  }
  if (state.orbitLabels !== undefined) {
    params.set("ol", state.orbitLabels ? "1" : "0");
  }
  return `?${params.toString()}`;
}

export function parseOrbitalUrlState(
  queryOrUrl: string,
): OrbitalUrlState {
  const query = queryOrUrl.includes("?")
    ? queryOrUrl.slice(queryOrUrl.indexOf("?") + 1).split("#")[0]
    : queryOrUrl.replace(/^[?#]/, "").split("#")[0];
  const params = new URLSearchParams(query);
  if (params.get("v") !== "1") {
    return {};
  }
  const state: {
    -readonly [Key in keyof OrbitalUrlState]: OrbitalUrlState[Key];
  } = {};

  const mode = params.get("m");
  if (mode && VALID_MODES.has(mode as TheatreMode)) {
    state.mode = mode as TheatreMode;
  }
  const atUtc = params.get("t");
  if (atUtc) {
    const at = new Date(atUtc);
    if (Number.isFinite(at.getTime())) {
      state.atUtc = at.toISOString();
    }
  }
  state.selectedSatelliteId = cleanIdentifier(params.get("sat"));
  state.selectedConstellationId = cleanIdentifier(params.get("con"));
  const speed = Number(params.get("spd"));
  if (
    params.has("spd") &&
    VALID_SPEEDS.has(speed)
  ) {
    state.speed = speed as OrbitalUrlState["speed"];
  }
  const follow = params.get("f");
  if (
    follow &&
    VALID_FOLLOW_VIEWS.has(follow as FollowView)
  ) {
    state.follow = follow as FollowView;
  }
  const encodedAoi = params.get("a");
  if (encodedAoi) {
    try {
      state.aoi = expandAoi(JSON.parse(encodedAoi));
    } catch {
      // Malformed share state is ignored without breaking the theatre.
    }
  }
  for (const [key, parameter] of [
    ["cloudLayer", "cl"],
    ["stars", "st"],
    ["orbitLabels", "ol"],
  ] as const) {
    const value = params.get(parameter);
    if (value === "0" || value === "1") {
      state[key] = value === "1";
    }
  }

  return Object.fromEntries(
    Object.entries(state).filter(
      ([, value]) => value !== undefined,
    ),
  ) as OrbitalUrlState;
}

export function createShareableUrl(
  baseUrl: string,
  state: OrbitalUrlState,
): string {
  const fragment = baseUrl.includes("#")
    ? `#${baseUrl.split("#").slice(1).join("#")}`
    : "";
  const base = baseUrl.split(/[?#]/)[0];
  return `${base}${serializeOrbitalUrlState(state)}${fragment}`;
}
