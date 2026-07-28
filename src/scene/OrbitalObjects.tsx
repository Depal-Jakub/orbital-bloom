import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Html, Line } from "@react-three/drei";
import { type ThreeEvent } from "@react-three/fiber";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  InstancedMesh,
  Matrix4,
  Object3D,
  PointsMaterial,
  Quaternion,
  Vector3,
} from "three";
import { constellations, getSatelliteById, syntheticCatalogue } from "../data/catalog";
import { computeEllipsoidFootprint } from "../lib/footprint";
import {
  createOrbitRequestId,
  runOrbitWorker,
} from "../lib/orbitWorkerClient";
import {
  compareCoverage,
  classifyEarthIllumination,
  eciToGeodetic,
  generateGroundTrack,
  propagateCatalogueAt,
  propagateSatellite,
  splitGroundTrackAtAntimeridian,
} from "../lib/orbit";
import type { CoverageResult, SensorType } from "../lib/orbit";
import { useOrbitalStore } from "../state/useOrbitalStore";
import {
  EARTH_RADIUS,
  eciToThreeDirection,
  eciToVisualPosition,
  latLonToVector3,
} from "./sceneMath";

const colorByKey: Record<string, string> = {
  "aurora-cyan": "#4cf4e8",
  ultraviolet: "#8465ff",
  "solar-amber": "#ffb347",
  "moon-white": "#f4f6ff",
  "critical-red": "#ff4d6d",
  "orbit-gray": "#6a7388",
};

const sensorVisuals: Record<
  SensorType,
  { color: string; aspect: number; opacity: number }
> = {
  optical: { color: "#4cf4e8", aspect: 1.35, opacity: 0.16 },
  sar: { color: "#8465ff", aspect: 2.1, opacity: 0.13 },
  thermal: { color: "#ffb347", aspect: 1.5, opacity: 0.15 },
  hyperspectral: { color: "#b38cff", aspect: 1.25, opacity: 0.15 },
  weather: { color: "#f4f6ff", aspect: 1, opacity: 0.1 },
  ocean: { color: "#39b8ff", aspect: 2.35, opacity: 0.13 },
  communications: { color: "#6a7388", aspect: 1, opacity: 0.08 },
};

function SelectedSatellite({
  timeMs,
  selectedId,
  showLabel,
}: {
  timeMs: number;
  selectedId: string;
  showLabel: boolean;
}) {
  const satellite = getSatelliteById(selectedId) ?? syntheticCatalogue[0];
  const state = useMemo(
    () => propagateSatellite(satellite, new Date(timeMs)),
    [satellite, timeMs],
  );
  const position = useMemo(() => eciToVisualPosition(state.eciPositionKm), [state.eciPositionKm]);
  const velocityDirection = useMemo(
    () => eciToThreeDirection(state.eciVelocityKmS),
    [state.eciVelocityKmS],
  );
  const quaternion = useMemo(() => {
    const radial = position.clone().normalize();
    const up = radial.clone();
    const forward = velocityDirection.clone().projectOnPlane(radial).normalize();
    const right = new Vector3().crossVectors(forward, up).normalize();
    const basis = new Matrix4().makeBasis(right, up, forward);
    return new Quaternion().setFromRotationMatrix(basis);
  }, [position, velocityDirection]);

  return (
    <group position={position} quaternion={quaternion} scale={0.72}>
      <mesh>
        <boxGeometry args={[0.13, 0.12, 0.18]} />
        <meshStandardMaterial color="#e8edf8" metalness={0.72} roughness={0.24} />
      </mesh>
      <mesh position={[-0.23, 0, 0]}>
        <boxGeometry args={[0.3, 0.018, 0.15]} />
        <meshBasicMaterial color="#496886" />
      </mesh>
      <mesh position={[0.23, 0, 0]}>
        <boxGeometry args={[0.3, 0.018, 0.15]} />
        <meshBasicMaterial color="#496886" />
      </mesh>
      <mesh position={[0, -0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.035, 0.055, 0.1, 12]} />
        <meshBasicMaterial color="#4cf4e8" transparent opacity={0.82} />
      </mesh>
      <mesh scale={0.3}>
        <sphereGeometry args={[0.48, 20, 12]} />
        <meshBasicMaterial
          color="#4cf4e8"
          transparent
          opacity={0.08}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {showLabel && (
        <Html transform={false} position={[0.2, 0.22, 0]} zIndexRange={[4, 0]}>
          <div className="scene-anchor-label">
            <i />
            <span>{satellite.name}</span>
          </div>
        </Html>
      )}
    </group>
  );
}

function SatelliteInstances({ timeMs }: { timeMs: number }) {
  const meshRef = useRef<InstancedMesh>(null);
  const selectedId = useOrbitalStore((state) => state.selectedId);
  const selectSatellite = useOrbitalStore((state) => state.selectSatellite);
  const timeBucket = Math.floor(timeMs / 500) * 500;
  const positions = useMemo(
    () => propagateCatalogueAt(syntheticCatalogue, new Date(timeBucket)),
    [timeBucket],
  );

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    const dummy = new Object3D();
    syntheticCatalogue.forEach((satellite, index) => {
      const offset = index * 6;
      const positionKm = {
        x: positions[offset],
        y: positions[offset + 1],
        z: positions[offset + 2],
      };
      const position = eciToVisualPosition(positionKm);
      dummy.position.copy(position);
      dummy.scale.setScalar(satellite.id === selectedId ? 0.07 : 0.042);
      dummy.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), position.clone().normalize());
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      mesh.setColorAt(index, new Color(colorByKey[satellite.colorKey] ?? "#6a7388"));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [positions, selectedId]);

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (event.instanceId === undefined) return;
    const satellite = syntheticCatalogue[event.instanceId];
    if (satellite) selectSatellite(satellite.id);
  };

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, syntheticCatalogue.length]}
      onClick={handleClick}
      frustumCulled={false}
    >
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial vertexColors transparent opacity={0.78} />
    </instancedMesh>
  );
}

function OrbitLines({ selectedId, timeMs }: { selectedId: string; timeMs: number }) {
  const satellite = getSatelliteById(selectedId) ?? syntheticCatalogue[0];
  const orbitBucket = Math.floor(timeMs / 1_800_000) * 1_800_000;
  const selectedOrbit = useMemo(() => {
    const points: Vector3[] = [];
    const samples = 200;
    const periodMs = satellite.periodMinutes * 60_000;
    for (let index = 0; index <= samples; index += 1) {
      const at = new Date(orbitBucket - periodMs * 0.52 + (index / samples) * periodMs * 1.04);
      points.push(eciToVisualPosition(propagateSatellite(satellite, at).eciPositionKm));
    }
    return points;
  }, [orbitBucket, satellite]);

  const comparisonOrbits = useMemo(
    () =>
      constellations
        .map((constellation) => syntheticCatalogue.find((item) => item.constellationId === constellation.id))
        .filter((item) => item && item.id !== selectedId)
        .slice(0, 5)
        .map((item) => {
          const points: Vector3[] = [];
          const samples = 96;
          const periodMs = item!.periodMinutes * 60_000;
          for (let index = 0; index <= samples; index += 1) {
            const at = new Date(orbitBucket - periodMs * 0.5 + (index / samples) * periodMs);
            points.push(eciToVisualPosition(propagateSatellite(item!, at).eciPositionKm));
          }
          return { id: item!.id, points };
        }),
    [orbitBucket, selectedId],
  );

  return (
    <group>
      {comparisonOrbits.map((orbit) => (
        <Line
          key={orbit.id}
          points={orbit.points}
          color="#6a7388"
          lineWidth={0.45}
          transparent
          opacity={0.17}
          depthWrite={false}
        />
      ))}
      <Line
        points={selectedOrbit.slice(0, Math.floor(selectedOrbit.length / 2))}
        color="#4cf4e8"
        lineWidth={0.8}
        transparent
        opacity={0.35}
        dashed
        dashScale={5}
        dashSize={0.18}
        gapSize={0.12}
        depthWrite={false}
      />
      <Line
        points={selectedOrbit.slice(Math.floor(selectedOrbit.length / 2))}
        color="#4cf4e8"
        lineWidth={1}
        transparent
        opacity={0.72}
        depthWrite={false}
      />
    </group>
  );
}

function GroundTrack({
  selectedId,
  timeMs,
}: {
  selectedId: string;
  timeMs: number;
}) {
  const satellite = getSatelliteById(selectedId) ?? syntheticCatalogue[0];
  const trackBucket = Math.floor(timeMs / 1_800_000) * 1_800_000;
  const segments = useMemo(() => {
    const periodMs = satellite.periodMinutes * 60_000;
    const points = generateGroundTrack(
      satellite,
      new Date(trackBucket - periodMs),
      new Date(trackBucket + periodMs),
      { stepSeconds: Math.max(20, Math.round(satellite.periodMinutes * 0.45)), maximumSamples: 640 },
    );
    return splitGroundTrackAtAntimeridian(points).map((segment) =>
      segment.map((point) =>
        latLonToVector3(point.latitudeDeg, point.longitudeDeg, EARTH_RADIUS + 0.018),
      ),
    );
  }, [satellite, trackBucket]);

  return (
    <>
      {segments.map((points, index) => (
        <Line
          key={index}
          points={points}
          color="#4cf4e8"
          lineWidth={0.7}
          transparent
          opacity={0.62}
          dashed
          dashScale={6}
          dashSize={0.11}
          gapSize={0.08}
          depthWrite={false}
        />
      ))}
    </>
  );
}

function buildBoundaryFan(
  centerLatitude: number,
  centerLongitude: number,
  boundary: readonly { latitudeDeg: number; longitudeDeg: number }[],
) {
  const vertices: number[] = [];
  const center = latLonToVector3(centerLatitude, centerLongitude, EARTH_RADIUS + 0.026);
  for (let index = 0; index < boundary.length; index += 1) {
    const next = (index + 1) % boundary.length;
    const a = latLonToVector3(
      boundary[index].latitudeDeg,
      boundary[index].longitudeDeg,
      EARTH_RADIUS + 0.026,
    );
    const b = latLonToVector3(
      boundary[next].latitudeDeg,
      boundary[next].longitudeDeg,
      EARTH_RADIUS + 0.026,
    );
    vertices.push(center.x, center.y, center.z, a.x, a.y, a.z, b.x, b.y, b.z);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(vertices), 3));
  geometry.computeVertexNormals();
  return geometry;
}

function SensorFootprint({
  selectedId,
  timeMs,
  offNadirDeg,
}: {
  selectedId: string;
  timeMs: number;
  offNadirDeg: number;
}) {
  const satellite = getSatelliteById(selectedId) ?? syntheticCatalogue[0];
  const footprint = useMemo(() => {
    const at = new Date(timeMs);
    const state = propagateSatellite(satellite, at);
    const subpoint = eciToGeodetic(state.eciPositionKm, at);
    const illumination = classifyEarthIllumination(state.eciPositionKm, at);
    const visual = sensorVisuals[satellite.sensorType];
    const boundary = computeEllipsoidFootprint(state.eciPositionKm, new Date(timeMs), {
      swathWidthKm: satellite.swathWidthKm,
      offNadirDeg,
      alongTrackAspect: visual.aspect,
      segments: 56,
    });
    const latitudeDeg =
      boundary.length > 0
        ? boundary.reduce((sum, point) => sum + point.latitudeDeg, 0) / boundary.length
        : subpoint.latitudeDeg;
    const longitudeDeg =
      boundary.length > 0
        ? (Math.atan2(
            boundary.reduce((sum, point) => sum + Math.sin((point.longitudeDeg * Math.PI) / 180), 0),
            boundary.reduce((sum, point) => sum + Math.cos((point.longitudeDeg * Math.PI) / 180), 0),
          ) *
            180) /
          Math.PI
        : subpoint.longitudeDeg;
    return { boundary, latitudeDeg, longitudeDeg, illumination };
  }, [offNadirDeg, satellite, timeMs]);
  const visual = sensorVisuals[satellite.sensorType];
  const footprintColor =
    footprint.illumination === "eclipsed" &&
    (satellite.sensorType === "optical" || satellite.sensorType === "hyperspectral")
      ? "#ff4d6d"
      : visual.color;
  const geometry = useMemo(
    () => buildBoundaryFan(footprint.latitudeDeg, footprint.longitudeDeg, footprint.boundary),
    [footprint],
  );
  const perimeter = useMemo(
    () =>
      [...footprint.boundary, footprint.boundary[0]]
        .filter(Boolean)
        .map((point) =>
          latLonToVector3(point.latitudeDeg, point.longitudeDeg, EARTH_RADIUS + 0.031),
        ),
    [footprint],
  );

  return (
    <group>
      <mesh geometry={geometry}>
        <meshBasicMaterial
          color={footprintColor}
          transparent
          opacity={
            footprint.illumination === "eclipsed" && satellite.sensorType === "optical"
              ? 0.07
              : visual.opacity
          }
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>
      <Line
        points={perimeter}
        color={footprintColor}
        lineWidth={1}
        transparent
        opacity={0.84}
        depthWrite={false}
      />
      <mesh position={latLonToVector3(footprint.latitudeDeg, footprint.longitudeDeg, EARTH_RADIUS + 0.044)}>
        <sphereGeometry args={[0.022, 12, 8]} />
        <meshBasicMaterial color="#f4f6ff" />
      </mesh>
    </group>
  );
}

function AoiOverlay() {
  const aoi = useOrbitalStore((state) => state.aoi);
  if (!aoi) return null;
  const [longitude, latitude] = aoi.center;
  const radiusDeg = Math.max(1.4, aoi.radiusKm / 111);
  const points =
    aoi.shape === "polygon" && aoi.vertices.length > 0
      ? [...aoi.vertices, aoi.vertices[0]].map(([vertexLongitude, vertexLatitude]) =>
          latLonToVector3(vertexLatitude, vertexLongitude, EARTH_RADIUS + 0.042),
        )
      : aoi.shape === "rectangle"
      ? [
          latLonToVector3(latitude - radiusDeg, longitude - radiusDeg, EARTH_RADIUS + 0.042),
          latLonToVector3(latitude - radiusDeg, longitude + radiusDeg, EARTH_RADIUS + 0.042),
          latLonToVector3(latitude + radiusDeg, longitude + radiusDeg, EARTH_RADIUS + 0.042),
          latLonToVector3(latitude + radiusDeg, longitude - radiusDeg, EARTH_RADIUS + 0.042),
          latLonToVector3(latitude - radiusDeg, longitude - radiusDeg, EARTH_RADIUS + 0.042),
        ]
      : Array.from({ length: 65 }, (_, index) => {
          const angle = (index / 64) * Math.PI * 2;
          const multiplier = aoi.shape === "polygon" ? 0.82 + (index % 10 === 0 ? 0.3 : 0) : 1;
          return latLonToVector3(
            latitude + Math.sin(angle) * radiusDeg * multiplier,
            longitude +
              (Math.cos(angle) * radiusDeg * multiplier) /
                Math.max(0.42, Math.cos((latitude * Math.PI) / 180)),
            EARTH_RADIUS + 0.042,
          );
        });

  return (
    <group>
      <Line
        points={points}
        color="#ffb347"
        lineWidth={1.35}
        transparent
        opacity={0.95}
        depthWrite={false}
      />
      <mesh position={latLonToVector3(latitude, longitude, EARTH_RADIUS + 0.045)}>
        <ringGeometry args={[0.025, 0.04, 24]} />
        <meshBasicMaterial color="#ffb347" transparent opacity={0.9} side={DoubleSide} />
      </mesh>
    </group>
  );
}

function CoverageBloom() {
  const selectedA = useOrbitalStore((state) => state.selectedConstellationA);
  const selectedB = useOrbitalStore((state) => state.selectedConstellationB);
  const compare = useOrbitalStore((state) => state.coverageCompare);
  const timeMs = useOrbitalStore((state) => state.simulatedTimeMs);
  const rangeHours = useOrbitalStore((state) => state.rangeHours);
  const timeBucket = Math.floor(timeMs / 3_600_000) * 3_600_000;
  const queryKey = `${selectedA}|${selectedB}|${rangeHours}|${timeBucket}`;
  const [coverage, setCoverage] = useState<{
    key: string;
    a: CoverageResult | null;
    b: CoverageResult | null;
  }>({ key: "", a: null, b: null });

  useEffect(() => {
    let cancelled = false;
    const halfRangeMs = (rangeHours * 3_600_000) / 2;
    const startUtc = new Date(timeBucket - halfRangeMs).toISOString();
    const endUtc = new Date(timeBucket + halfRangeMs).toISOString();
    const stepSeconds = rangeHours <= 24 ? 300 : rangeHours <= 72 ? 600 : 1_200;
    const idsFor = (constellationId: string) =>
      syntheticCatalogue
        .filter((satellite) => satellite.constellationId === constellationId)
        .map((satellite) => satellite.id);

    setCoverage({ key: queryKey, a: null, b: null });
    void Promise.all([
      runOrbitWorker({
        type: "coverage",
        requestId: createOrbitRequestId("coverage-a"),
        satelliteIds: idsFor(selectedA),
        startUtc,
        endUtc,
        stepSeconds,
        cellSizeDeg: 4,
      }),
      runOrbitWorker({
        type: "coverage",
        requestId: createOrbitRequestId("coverage-b"),
        satelliteIds: idsFor(selectedB),
        startUtc,
        endUtc,
        stepSeconds,
        cellSizeDeg: 4,
      }),
    ])
      .then(([responseA, responseB]) => {
        if (
          cancelled ||
          responseA.type !== "coverage" ||
          responseB.type !== "coverage"
        ) {
          return;
        }
        setCoverage({
          key: queryKey,
          a: responseA.result,
          b: responseB.result,
        });
      })
      .catch(() => {
        if (!cancelled) setCoverage({ key: queryKey, a: null, b: null });
      });
    return () => {
      cancelled = true;
    };
  }, [queryKey, rangeHours, selectedA, selectedB, timeBucket]);

  const currentCoverage =
    coverage.key === queryKey ? coverage : { key: queryKey, a: null, b: null };
  const { geometry, material } = useMemo(() => {
    const renderCells =
      currentCoverage.a && currentCoverage.b
        ? compare === "difference"
          ? compareCoverage(currentCoverage.a, currentCoverage.b).map((cell) => ({
              id: cell.id,
              latitudeDeg: cell.latitudeDeg,
              longitudeDeg: cell.longitudeDeg,
              magnitude: Math.abs(cell.difference),
              signed: cell.difference,
            }))
          : (compare === "a" ? currentCoverage.a.cells : currentCoverage.b.cells).map(
              (cell) => ({
                id: cell.id,
                latitudeDeg: cell.latitudeDeg,
                longitudeDeg: cell.longitudeDeg,
                magnitude: cell.visits,
                signed: cell.visits,
              }),
            )
        : [];
    const maximum = Math.max(1, ...renderCells.map((cell) => cell.magnitude));
    const positions: number[] = [];
    const colors: number[] = [];
    for (const cell of renderCells) {
      if (cell.magnitude <= 0) continue;
      const value = cell.magnitude / maximum;
      const point = latLonToVector3(cell.latitudeDeg, cell.longitudeDeg, EARTH_RADIUS + 0.04);
      positions.push(point.x, point.y, point.z);
      const baseColor =
        compare === "difference"
          ? cell.signed > 0
            ? "#8465ff"
            : "#ffb347"
          : value > 0.72
            ? "#8465ff"
            : "#4cf4e8";
      const color = new Color(baseColor).multiplyScalar(0.42 + value * 0.78);
      colors.push(color.r, color.g, color.b);
    }
    const pointGeometry = new BufferGeometry();
    pointGeometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
    pointGeometry.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
    const pointMaterial = new PointsMaterial({
      size: 0.045,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: AdditiveBlending,
      sizeAttenuation: true,
    });
    return { geometry: pointGeometry, material: pointMaterial };
  }, [compare, currentCoverage.a, currentCoverage.b]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  return <points geometry={geometry} material={material} />;
}

export function OrbitalObjects({ earthRotationY }: { earthRotationY: number }) {
  const simulatedTimeMs = useOrbitalStore((state) => state.simulatedTimeMs);
  const selectedId = useOrbitalStore((state) => state.selectedId);
  const layers = useOrbitalStore((state) => state.layers);
  const mode = useOrbitalStore((state) => state.mode);
  const offNadirDeg = useOrbitalStore((state) => state.offNadirDeg);

  return (
    <>
      <OrbitLines selectedId={selectedId} timeMs={simulatedTimeMs} />
      <SatelliteInstances timeMs={simulatedTimeMs} />
      <SelectedSatellite
        timeMs={simulatedTimeMs}
        selectedId={selectedId}
        showLabel={layers.orbitLabels}
      />
      <group rotation={[0, earthRotationY, 0]}>
        {layers.groundTrack && <GroundTrack selectedId={selectedId} timeMs={simulatedTimeMs} />}
        {layers.footprints && (
          <SensorFootprint selectedId={selectedId} timeMs={simulatedTimeMs} offNadirDeg={offNadirDeg} />
        )}
        <AoiOverlay />
        {mode === "coverage" && <CoverageBloom />}
      </group>
    </>
  );
}

export function selectedVisualPosition(selectedId: string, timeMs: number) {
  const satellite = getSatelliteById(selectedId) ?? syntheticCatalogue[0];
  return eciToVisualPosition(propagateSatellite(satellite, new Date(timeMs)).eciPositionKm);
}
