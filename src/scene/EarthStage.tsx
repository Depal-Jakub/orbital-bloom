import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Html, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Body, GeoVector } from "astronomy-engine";
import { Color, DoubleSide, Quaternion, Vector3 } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { approximateSubsolarPoint, greenwichMeanSiderealTimeRadians } from "../lib/orbit";
import { useOrbitalStore } from "../state/useOrbitalStore";
import { StaticFallback } from "../components/StaticFallback";
import { EarthGlobe } from "./EarthGlobe";
import { OrbitalObjects, selectedVisualPosition } from "./OrbitalObjects";
import { StarField } from "./StarField";
import { EARTH_RADIUS, eciToThreeDirection, latLonToVector3 } from "./sceneMath";

const celestialDirection = (body: Body, date: Date) => {
  const vector = GeoVector(body, date, true);
  return eciToThreeDirection({ x: vector.x, y: vector.y, z: vector.z });
};

function SceneReadySignal() {
  const setSceneReady = useOrbitalStore((state) => state.setSceneReady);

  useEffect(() => {
    setSceneReady(true);
  }, [setSceneReady]);

  return null;
}

function CameraRig({ controlsRef }: { controlsRef: RefObject<OrbitControlsImpl | null> }) {
  const camera = useThree((state) => state.camera);
  const selectedId = useOrbitalStore((state) => state.selectedId);
  const simulatedTimeMs = useOrbitalStore((state) => state.simulatedTimeMs);
  const followView = useOrbitalStore((state) => state.followView);
  const followDistance = useOrbitalStore((state) => state.followDistance);
  const reducedMotion = useOrbitalStore((state) => state.reducedMotion);
  const choreographyStep = useOrbitalStore((state) => state.choreographyStep);
  const localResetNonce = useOrbitalStore((state) => state.localResetNonce);
  const requestedDistance = useRef(7.6);
  const previousReset = useRef(localResetNonce);

  useEffect(() => {
    const handleCameraCommand = (event: Event) => {
      const command = (event as CustomEvent<"zoom-in" | "zoom-out" | "reset">).detail;
      if (command === "reset") {
        camera.position.set(0, 0.2, 7.6);
        controlsRef.current?.target.set(0, 0, 0);
        controlsRef.current?.update();
        requestedDistance.current = 7.6;
        return;
      }
      const scale = command === "zoom-in" ? 0.82 : 1.2;
      const length = Math.min(12, Math.max(4.2, camera.position.length() * scale));
      camera.position.setLength(length);
      requestedDistance.current = length;
      controlsRef.current?.update();
    };
    window.addEventListener("orbital-camera", handleCameraCommand);
    return () => window.removeEventListener("orbital-camera", handleCameraCommand);
  }, [camera, controlsRef]);

  useFrame((_, delta) => {
    const damping = reducedMotion ? 1 : 1 - Math.exp(-delta * 2.8);
    const target = selectedVisualPosition(selectedId, simulatedTimeMs);
    const radial = target.clone().normalize();
    const tangent = new Vector3(-radial.z, radial.y * 0.15, radial.x).normalize();

    if (previousReset.current !== localResetNonce) {
      previousReset.current = localResetNonce;
      camera.position.lerp(new Vector3(0, 0.2, 7.6), damping);
      controlsRef.current?.target.lerp(new Vector3(), damping);
      controlsRef.current?.update();
      return;
    }

    if (choreographyStep >= 0) {
      const choreographyPositions = [
        new Vector3(-0.8, 1.8, 7.8),
        new Vector3(4.8, 0.7, 5.6),
        new Vector3(-4.8, 2.5, 5.2),
        new Vector3(1.5, -1.4, 6.1),
        new Vector3(0.3, 4.7, 5.8),
      ];
      camera.position.lerp(choreographyPositions[choreographyStep], damping);
      controlsRef.current?.target.lerp(new Vector3(), damping);
      controlsRef.current?.update();
      return;
    }

    if (followView === "off") return;
    const distance = [0, 1.15, 1.75, 2.45][followDistance];
    const desired =
      followView === "orbit"
        ? target.clone().add(radial.multiplyScalar(distance)).add(tangent.multiplyScalar(0.9))
        : followView === "nadir"
          ? target.clone().add(radial.multiplyScalar(distance * 0.55))
          : radial.multiplyScalar(EARTH_RADIUS + 0.75).add(tangent.multiplyScalar(-1.4));
    camera.position.lerp(desired, damping);
    const lookTarget = followView === "nadir" ? new Vector3() : target;
    controlsRef.current?.target.lerp(lookTarget, damping);
    controlsRef.current?.update();
  });

  return null;
}

function SurfaceMarker({
  latitudeDeg,
  longitudeDeg,
  color,
  label,
}: {
  latitudeDeg: number;
  longitudeDeg: number;
  color: string;
  label: string;
}) {
  const position = latLonToVector3(latitudeDeg, longitudeDeg, EARTH_RADIUS + 0.045);
  const quaternion = new Quaternion().setFromUnitVectors(
    new Vector3(0, 0, 1),
    position.clone().normalize(),
  );

  return (
    <group position={position} quaternion={quaternion}>
      <mesh>
        <ringGeometry args={[0.026, 0.043, 28]} />
        <meshBasicMaterial color={color} transparent opacity={0.96} side={DoubleSide} />
      </mesh>
      <mesh scale={0.25}>
        <circleGeometry args={[0.03, 20]} />
        <meshBasicMaterial color={color} side={DoubleSide} />
      </mesh>
      <Html transform={false} position={[0.08, 0.08, 0]} zIndexRange={[3, 0]}>
        <span className="surface-label" style={{ color }}>
          {label}
        </span>
      </Html>
    </group>
  );
}

function CelestialMarkers({
  sunDirection,
  moonDirection,
}: {
  sunDirection: Vector3;
  moonDirection: Vector3;
}) {
  const mode = useOrbitalStore((state) => state.mode);
  const moon = useOrbitalStore((state) => state.layers.moon);
  if (mode !== "sunlight" && !moon) return null;

  return (
    <>
      <group position={sunDirection.clone().multiplyScalar(6.1)}>
        <mesh>
          <sphereGeometry args={[0.09, 20, 16]} />
          <meshBasicMaterial color="#ffb347" />
        </mesh>
        <Html transform={false} position={[0.14, 0.05, 0]} zIndexRange={[3, 0]}>
          <span className="celestial-label is-sun">SUN</span>
        </Html>
      </group>
      {moon && (
        <group position={moonDirection.clone().multiplyScalar(6.4)}>
          <mesh>
            <sphereGeometry args={[0.075, 20, 16]} />
            <meshStandardMaterial color="#dce3ef" roughness={0.88} />
          </mesh>
          <Html transform={false} position={[0.12, 0.04, 0]} zIndexRange={[3, 0]}>
            <span className="celestial-label">MOON</span>
          </Html>
        </group>
      )}
    </>
  );
}

function Scene() {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const timeMs = useOrbitalStore((state) => state.simulatedTimeMs);
  const mode = useOrbitalStore((state) => state.mode);
  const layers = useOrbitalStore((state) => state.layers);
  const aoi = useOrbitalStore((state) => state.aoi);
  const aoiTool = useOrbitalStore((state) => state.aoiTool);
  const aoiDrawing = useOrbitalStore((state) => state.aoiDrawing);
  const followView = useOrbitalStore((state) => state.followView);
  const choreographyStep = useOrbitalStore((state) => state.choreographyStep);
  const setAoi = useOrbitalStore((state) => state.setAoi);
  const setChoreographyPlaying = useOrbitalStore((state) => state.setChoreographyPlaying);
  const setFollowView = useOrbitalStore((state) => state.setFollowView);
  const date = useMemo(() => new Date(timeMs), [timeMs]);
  const sunDirection = useMemo(() => celestialDirection(Body.Sun, date), [date]);
  const moonDirection = useMemo(() => celestialDirection(Body.Moon, date), [date]);
  const earthRotationY = useMemo(
    () => greenwichMeanSiderealTimeRadians(date) + Math.PI,
    [date],
  );
  const subsolarPoint = useMemo(() => approximateSubsolarPoint(date), [date]);

  const defineAoi = (latitudeDeg: number, longitudeDeg: number) => {
    if (!aoiDrawing) return;
    if (aoiTool === "polygon") {
      const vertices =
        aoi?.shape === "polygon" && !aoi.committed
          ? [...aoi.vertices, [longitudeDeg, latitudeDeg] as [number, number]].slice(0, 12)
          : ([[longitudeDeg, latitudeDeg]] as Array<[number, number]>);
      const center: [number, number] = [
        vertices.reduce((sum, vertex) => sum + vertex[0], 0) / vertices.length,
        vertices.reduce((sum, vertex) => sum + vertex[1], 0) / vertices.length,
      ];
      setAoi({
        shape: "polygon",
        center,
        radiusKm: Math.max(
          18,
          ...vertices.map((vertex) =>
            Math.hypot((vertex[0] - center[0]) * 80, (vertex[1] - center[1]) * 111),
          ),
        ),
        committed: false,
        vertices,
      });
      return;
    }
    const radiusKm = aoiTool === "point" ? 18 : aoiTool === "circle" ? 420 : 560;
    setAoi({
      shape: aoiTool,
      center: [longitudeDeg, latitudeDeg],
      radiusKm,
      committed: true,
      vertices: [],
    });
  };

  return (
    <>
      <color attach="background" args={["#03050a"]} />
      <ambientLight intensity={0.34} />
      <directionalLight position={sunDirection.clone().multiplyScalar(9)} intensity={2.2} color="#e9f5ff" />
      {layers.stars && <StarField count={1_050} />}
      <EarthGlobe
        rotationY={earthRotationY}
        sunDirection={sunDirection}
        clouds={layers.clouds}
        graticule={layers.graticule}
        coverageMode={mode === "coverage"}
        onSurfacePoint={defineAoi}
      >
        {mode === "sunlight" && (
          <SurfaceMarker
            latitudeDeg={subsolarPoint.latitudeDeg}
            longitudeDeg={subsolarPoint.longitudeDeg}
            color="#ffb347"
            label="SUBSOLAR"
          />
        )}
      </EarthGlobe>
      <OrbitalObjects earthRotationY={earthRotationY} />
      <CelestialMarkers sunDirection={sunDirection} moonDirection={moonDirection} />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enabled={followView === "off" && choreographyStep < 0}
        enablePan={false}
        enableDamping
        dampingFactor={0.065}
        minDistance={4.15}
        maxDistance={12}
        minPolarAngle={0.18}
        maxPolarAngle={Math.PI - 0.18}
        rotateSpeed={0.42}
        zoomSpeed={0.7}
        onStart={() => {
          setChoreographyPlaying(false);
          setFollowView("off");
        }}
      />
      <CameraRig controlsRef={controlsRef} />
      <SceneReadySignal />
    </>
  );
}

export default function EarthStage() {
  const quality = useOrbitalStore((state) => state.quality);
  const [visible, setVisible] = useState(!document.hidden);
  const [contextLost, setContextLost] = useState(false);
  const dpr =
    quality === "low"
      ? 1
      : quality === "high"
        ? Math.min(window.devicePixelRatio, 2)
        : Math.min(window.devicePixelRatio, window.innerWidth < 700 ? 1.25 : 1.65);

  useEffect(() => {
    const handleVisibility = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  if (contextLost) return <StaticFallback />;

  return (
    <div className="orbital-canvas" aria-hidden="true">
      <Canvas
        dpr={dpr}
        frameloop={visible ? "always" : "never"}
        camera={{ position: [0, 0.2, 7.6], fov: 42, near: 0.05, far: 80 }}
        gl={{
          antialias: quality !== "low",
          alpha: false,
          powerPreference: "high-performance",
          preserveDrawingBuffer: true,
        }}
        onCreated={({ gl }) => {
          gl.setPixelRatio(dpr);
          gl.setClearColor(new Color("#03050a"));
          const canvas = gl.domElement;
          canvas.addEventListener(
            "webglcontextlost",
            (event) => {
              event.preventDefault();
              window.setTimeout(() => {
                const activeCanvas =
                  document.querySelector<HTMLCanvasElement>(".orbital-canvas canvas");
                if (canvas.isConnected && activeCanvas === canvas) setContextLost(true);
              }, 250);
            },
            { once: true },
          );
        }}
      >
        <Scene />
      </Canvas>
    </div>
  );
}
