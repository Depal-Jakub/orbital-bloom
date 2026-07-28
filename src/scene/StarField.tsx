import { useMemo } from "react";
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, PointsMaterial } from "three";
import { seededRandom } from "./sceneMath";

export function StarField({ count = 1_100 }: { count?: number }) {
  const { geometry, material } = useMemo(() => {
    const random = seededRandom(0x0b10_0f17);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const warm = new Color("#ffddb0");
    const cool = new Color("#c6e4ff");
    const white = new Color("#f4f6ff");
    for (let index = 0; index < count; index += 1) {
      const theta = random() * Math.PI * 2;
      const z = random() * 2 - 1;
      const radius = 22 + random() * 16;
      const planar = Math.sqrt(1 - z * z);
      positions[index * 3] = Math.cos(theta) * planar * radius;
      positions[index * 3 + 1] = z * radius;
      positions[index * 3 + 2] = Math.sin(theta) * planar * radius;
      const color = random() > 0.88 ? warm : random() > 0.62 ? cool : white;
      const brightness = 0.26 + random() * 0.58;
      colors[index * 3] = color.r * brightness;
      colors[index * 3 + 1] = color.g * brightness;
      colors[index * 3 + 2] = color.b * brightness;
    }
    const starGeometry = new BufferGeometry();
    starGeometry.setAttribute("position", new BufferAttribute(positions, 3));
    starGeometry.setAttribute("color", new BufferAttribute(colors, 3));
    const starMaterial = new PointsMaterial({
      size: 0.018,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.8,
      vertexColors: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    return { geometry: starGeometry, material: starMaterial };
  }, [count]);

  return <points geometry={geometry} material={material} />;
}
