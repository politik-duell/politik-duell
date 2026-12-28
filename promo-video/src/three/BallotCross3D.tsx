import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';

const CROSS_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Resolution-independent 3D organic Kuli-Kreuz (#1238a6) shader
 * with smooth two-stroke stroke-dashoffset progression.
 * Stays razor-sharp even in tight macro close-ups.
 */
const CROSS_FRAG = /* glsl */ `
  uniform float uStroke1;
  uniform float uStroke2;
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;

  // Distance from point p to quadratic-curved pen stroke sampled along [0, progress]
  float sdPenStroke(vec2 p, vec2 a, vec2 ctrl, vec2 b, float progress, float halfWidth) {
    if (progress <= 0.001) return 10.0;
    float minD = 10.0;
    const int STEPS = 18;
    vec2 prev = a;
    for (int i = 1; i <= STEPS; i++) {
      float t = (float(i) / float(STEPS)) * progress;
      float omt = 1.0 - t;
      vec2 cur = omt * omt * a + 2.0 * omt * t * ctrl + t * t * b;
      vec2 pa = p - prev;
      vec2 ba = cur - prev;
      float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.00001), 0.0, 1.0);
      float d = length(pa - ba * h);
      minD = min(minD, d);
      prev = cur;
    }
    return minD - halfWidth;
  }

  void main() {
    // Stroke 1: Top-left -> bottom-right with slight natural hand-drawn bow
    float d1 = sdPenStroke(
      vUv,
      vec2(0.16, 0.84),
      vec2(0.51, 0.47),
      vec2(0.84, 0.17),
      uStroke1,
      0.068
    );

    // Stroke 2: Top-right -> bottom-left with slight natural hand-drawn bow
    float d2 = sdPenStroke(
      vUv,
      vec2(0.83, 0.83),
      vec2(0.47, 0.51),
      vec2(0.17, 0.16),
      uStroke2,
      0.068
    );

    float d = min(d1, d2);
    float alpha = (1.0 - smoothstep(-0.018, 0.018, d)) * uOpacity;
    if (alpha <= 0.005) discard;

    gl_FragColor = vec4(uColor, alpha);
    #include <colorspace_fragment>
  }
`;

export type BallotCross3DProps = {
  position: [number, number, number];
  size: number;
  /** Stroke 1 progression (0..1) */
  stroke1: number;
  /** Stroke 2 progression (0..1) */
  stroke2: number;
  opacity?: number;
  color?: string;
};

export const BallotCross3D: React.FC<BallotCross3DProps> = ({
  position,
  size,
  stroke1,
  stroke2,
  opacity = 1,
  color = '#1238a6',
}) => {
  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: CROSS_VERT,
      fragmentShader: CROSS_FRAG,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      uniforms: {
        uStroke1: { value: 0 },
        uStroke2: { value: 0 },
        uOpacity: { value: 1 },
        uColor: { value: new THREE.Color(color) },
      },
    });
  }, [color]);

  material.uniforms.uStroke1.value = stroke1;
  material.uniforms.uStroke2.value = stroke2;
  material.uniforms.uOpacity.value = opacity;

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  if (opacity <= 0.005 || (stroke1 <= 0.001 && stroke2 <= 0.001)) {
    return null;
  }

  return (
    <mesh position={position} material={material} renderOrder={20}>
      <planeGeometry args={[size, size]} />
    </mesh>
  );
};
