import { type ReactNode, useEffect, useMemo, useRef } from "react";
import { Line, useTexture } from "@react-three/drei";
import { type ThreeEvent } from "@react-three/fiber";
import {
  AdditiveBlending,
  BackSide,
  Color,
  DoubleSide,
  Group,
  NoColorSpace,
  ShaderMaterial,
  SRGBColorSpace,
  Texture,
  Vector3,
} from "three";
import { EARTH_RADIUS, latLonToVector3 } from "./sceneMath";

const vertexShader = `
varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vWorldPosition;

void main() {
  vUv = uv;
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  vWorldPosition = worldPosition.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
`;

const fragmentShader = `
uniform sampler2D dayMap;
uniform sampler2D nightMap;
uniform vec3 sunDirection;
uniform float coverageMode;
varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vWorldPosition;

void main() {
  vec3 normal = normalize(vWorldNormal);
  float incidence = dot(normal, normalize(sunDirection));
  float daylight = smoothstep(-0.11, 0.22, incidence);
  float darkness = 1.0 - smoothstep(-0.17, 0.03, incidence);
  float twilight = 1.0 - smoothstep(0.01, 0.17, abs(incidence));

  vec3 dayColor = texture2D(dayMap, vUv).rgb;
  float nightSignal = texture2D(nightMap, vUv).r;
  vec3 nightColor = vec3(1.0, 0.52, 0.20) * pow(nightSignal, 1.25) * darkness * 1.85;
  vec3 oceanDepth = mix(vec3(0.003, 0.012, 0.028), dayColor * 0.96, daylight);
  vec3 color = oceanDepth + nightColor;
  color += vec3(1.0, 0.39, 0.12) * twilight * 0.035;
  color = mix(color, color * vec3(0.22, 0.42, 0.66), coverageMode * 0.72);
  gl_FragColor = vec4(color, 1.0);
}
`;

const atmosphereVertex = `
varying vec3 vNormal;
varying vec3 vWorldPosition;
void main() {
  vNormal = normalize(normalMatrix * normal);
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  vWorldPosition = worldPosition.xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const atmosphereFragment = `
uniform vec3 sunDirection;
varying vec3 vNormal;
varying vec3 vWorldPosition;
void main() {
  vec3 viewDirection = normalize(cameraPosition - vWorldPosition);
  float rim = pow(1.0 - max(0.0, dot(normalize(vNormal), viewDirection)), 3.5);
  float solar = smoothstep(-0.25, 0.35, dot(normalize(vWorldPosition), normalize(sunDirection)));
  vec3 color = mix(vec3(0.12, 0.23, 0.63), vec3(0.30, 0.96, 0.91), solar);
  gl_FragColor = vec4(color, rim * (0.12 + solar * 0.38));
}
`;

function buildGraticule() {
  const lines: Vector3[][] = [];
  for (let latitude = -60; latitude <= 60; latitude += 30) {
    const points: Vector3[] = [];
    for (let longitude = -180; longitude <= 180; longitude += 4) {
      points.push(latLonToVector3(latitude, longitude, EARTH_RADIUS + 0.012));
    }
    lines.push(points);
  }
  for (let longitude = -150; longitude < 180; longitude += 30) {
    const points: Vector3[] = [];
    for (let latitude = -90; latitude <= 90; latitude += 3) {
      points.push(latLonToVector3(latitude, longitude, EARTH_RADIUS + 0.012));
    }
    lines.push(points);
  }
  return lines;
}

interface EarthGlobeProps {
  rotationY: number;
  sunDirection: Vector3;
  clouds: boolean;
  graticule: boolean;
  coverageMode: boolean;
  onSurfacePoint: (latitudeDeg: number, longitudeDeg: number) => void;
  children?: ReactNode;
}

export function EarthGlobe({
  rotationY,
  sunDirection,
  clouds,
  graticule,
  coverageMode,
  onSurfacePoint,
  children,
}: EarthGlobeProps) {
  const groupRef = useRef<Group>(null);
  const [dayMap, nightMap, cloudMap] = useTexture([
    "/assets/earth-day-2048.jpg",
    "/assets/earth-night-2048.jpg",
    "/assets/earth-clouds-2048.jpg",
  ]) as Texture[];
  dayMap.colorSpace = SRGBColorSpace;
  nightMap.colorSpace = NoColorSpace;
  cloudMap.colorSpace = NoColorSpace;
  dayMap.anisotropy = 4;
  nightMap.anisotropy = 4;
  cloudMap.anisotropy = 4;

  const earthMaterial = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          dayMap: { value: dayMap },
          nightMap: { value: nightMap },
          sunDirection: { value: sunDirection.clone() },
          coverageMode: { value: coverageMode ? 1 : 0 },
        },
        vertexShader,
        fragmentShader,
      }),
    [coverageMode, dayMap, nightMap, sunDirection],
  );

  const atmosphereMaterial = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          sunDirection: { value: sunDirection.clone() },
        },
        vertexShader: atmosphereVertex,
        fragmentShader: atmosphereFragment,
        transparent: true,
        depthWrite: false,
        side: BackSide,
        blending: AdditiveBlending,
      }),
    [sunDirection],
  );

  useEffect(() => {
    earthMaterial.uniforms.sunDirection.value.copy(sunDirection);
    earthMaterial.uniforms.coverageMode.value = coverageMode ? 1 : 0;
    atmosphereMaterial.uniforms.sunDirection.value.copy(sunDirection);
  }, [atmosphereMaterial, coverageMode, earthMaterial, sunDirection]);

  const graticuleLines = useMemo(buildGraticule, []);

  const handleSurfaceClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (!groupRef.current) return;
    const local = groupRef.current.worldToLocal(event.point.clone()).normalize();
    const latitudeDeg = (Math.asin(local.y) * 180) / Math.PI;
    const longitudeDeg = (Math.atan2(-local.z, local.x) * 180) / Math.PI;
    onSurfacePoint(latitudeDeg, longitudeDeg);
  };

  return (
    <group ref={groupRef} rotation={[0, rotationY, 0]}>
      <mesh material={earthMaterial} onClick={handleSurfaceClick} receiveShadow>
        <sphereGeometry args={[EARTH_RADIUS, 128, 96]} />
      </mesh>
      {clouds && (
        <mesh>
          <sphereGeometry args={[EARTH_RADIUS + 0.018, 96, 64]} />
          <meshPhongMaterial
            color={new Color("#dfeeff")}
            alphaMap={cloudMap}
            transparent
            opacity={0.2}
            depthWrite={false}
            side={DoubleSide}
          />
        </mesh>
      )}
      {graticule &&
        graticuleLines.map((points, index) => (
          <Line
            key={index}
            points={points}
            color="#60718f"
            lineWidth={0.45}
            transparent
            opacity={0.22}
            depthWrite={false}
          />
        ))}
      {children}
      <mesh material={atmosphereMaterial} scale={1.055}>
        <sphereGeometry args={[EARTH_RADIUS, 96, 64]} />
      </mesh>
    </group>
  );
}
