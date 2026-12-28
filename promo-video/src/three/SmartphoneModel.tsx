import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useTexture } from '@react-three/drei';
import { staticFile } from 'remotion';
import { COLORS } from '../design/tokens';

/** Exact 1290 x 2796 iPhone screenshot proportions */
const SCREEN_ASPECT = 1290 / 2796; // 0.461373
const SCREEN_H = 2.26;
const SCREEN_W = SCREEN_H * SCREEN_ASPECT; // 1.0427

const BEZEL_X = 0.042;
const BEZEL_Y = 0.048;
const BODY_W = SCREEN_W + BEZEL_X * 2; // 1.1267
const BODY_H = SCREEN_H + BEZEL_Y * 2; // 2.356
const BODY_D = 0.098;
const BODY_RADIUS = 0.155;
const SCREEN_RADIUS = 0.116;

const createRoundedRectShape = (w: number, h: number, r: number): THREE.Shape => {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const rad = Math.min(r, hw, hh);
  s.moveTo(-hw + rad, -hh);
  s.lineTo(hw - rad, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + rad);
  s.lineTo(hw, hh - rad);
  s.quadraticCurveTo(hw, hh, hw - rad, hh);
  s.lineTo(-hw + rad, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - rad);
  s.lineTo(-hw, -hh + rad);
  s.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
  return s;
};

const SCREEN_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SCREEN_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTex1;
  uniform sampler2D uTex2;
  uniform sampler2D uTex3;
  uniform float uMix12;
  uniform float uMix23;
  uniform float uSheenPos;
  uniform float uSheenIntensity;
  uniform float uOpacity;
  uniform float uAspect;
  uniform float uRadius;
  uniform float uTap1;
  uniform float uTap2;
  uniform float uDuellFocus;
  uniform float uFactsFocus;

  varying vec2 vUv;

  float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + vec2(r);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  // Subtle concentric Stimmblau tap ripple rendered directly in 3D screen space
  vec3 applyTapRipple(vec3 col, vec2 uv, vec2 center, float t, float activeMask) {
    if (t <= 0.001 || t >= 0.999 || activeMask <= 0.01) return col;
    vec2 d = (uv - center) * vec2(uAspect, 1.0);
    float dist = length(d);
    float radius = mix(0.012, 0.135, t);
    float fade = sin(t * 3.14159265) * (1.0 - t * 0.45) * activeMask;
    float ring = exp(-pow((dist - radius) * 62.0, 2.0)) * fade;
    float core = exp(-pow(dist * 34.0, 2.0)) * (1.0 - t) * 0.55 * activeMask;
    vec3 stimmblau = vec3(0.122, 0.294, 0.722);
    return mix(col, stimmblau, clamp((ring * 0.55 + core * 0.42), 0.0, 0.65));
  }

  // Crisp subtle editorial highlight frame around a real UI card region
  vec3 applyRegionGlow(vec3 col, vec2 uv, vec2 minUv, vec2 maxUv, float strength, vec3 tint) {
    if (strength <= 0.001) return col;
    vec2 center = (minUv + maxUv) * 0.5;
    vec2 halfB = (maxUv - minUv) * 0.5 * vec2(uAspect, 1.0);
    vec2 p = (uv - center) * vec2(uAspect, 1.0);
    float sd = sdRoundedBox(p, halfB, 0.018);
    // Soft outer border accent + subtle inner warmth, zero obstruction of text
    float border = exp(-pow(sd * 220.0, 2.0)) * strength * 0.52;
    float inside = (1.0 - smoothstep(-0.002, 0.004, sd)) * strength * 0.06;
    return mix(col, tint, clamp(border + inside, 0.0, 0.55));
  }

  void main() {
    // Aspect-correct rounded corner alpha mask
    vec2 centered = (vUv - 0.5) * vec2(uAspect, 1.0);
    vec2 halfSize = vec2(uAspect * 0.5, 0.5);
    float dist = sdRoundedBox(centered, halfSize, uRadius);
    float cornerAlpha = 1.0 - smoothstep(-0.0025, 0.0025, dist);
    if (cornerAlpha < 0.001) discard;

    // Subtle editorial vertical offset during screen crossfades
    vec2 uv1 = vUv + vec2(0.0, uMix12 * 0.014);
    vec2 uv2 = vUv + vec2(0.0, -(1.0 - uMix12) * 0.014 + uMix23 * 0.014);
    vec2 uv3 = vUv + vec2(0.0, -(1.0 - uMix23) * 0.014);

    vec4 c1 = texture2D(uTex1, clamp(uv1, 0.0, 1.0));
    vec4 c2 = texture2D(uTex2, clamp(uv2, 0.0, 1.0));
    vec4 c3 = texture2D(uTex3, clamp(uv3, 0.0, 1.0));

    vec3 screenColor = mix(c1.rgb, c2.rgb, uMix12);
    screenColor = mix(screenColor, c3.rgb, uMix23);

    // Feature 1: subtle tap ripples directly on the 2 real checked causes in screen-1-problem.png
    float s1Mask = 1.0 - uMix12;
    screenColor = applyTapRipple(screenColor, vUv, vec2(0.24, 0.528), uTap1, s1Mask);
    screenColor = applyTapRipple(screenColor, vUv, vec2(0.24, 0.268), uTap2, s1Mask);

    // Feature 2: subtle editorial focus accent on the real "Blind-Duell" card in screen-2-duell.png
    float s2Mask = uMix12 * (1.0 - uMix23);
    screenColor = applyRegionGlow(
      screenColor,
      vUv,
      vec2(0.08, 0.055),
      vec2(0.92, 0.145),
      uDuellFocus * s2Mask,
      vec3(0.184, 0.620, 0.478) // Brand Green #2f9e7a
    );

    // Feature 3: subtle editorial focus accent on "6 Punkte & Programmzitat" in screen-3-aufloesung.png
    screenColor = applyRegionGlow(
      screenColor,
      vUv,
      vec2(0.085, 0.225),
      vec2(0.915, 0.48),
      uFactsFocus * uMix23,
      vec3(0.122, 0.294, 0.722) // Brand Stimmblau #1f4bb8
    );

    // Subtle diagonal daylight glass sheen (soft studio window reflection)
    float diag = (vUv.x * 0.72 + (1.0 - vUv.y) * 0.52);
    float centerSheen = fract(uSheenPos) * 1.38 - 0.14;
    float band1 = exp(-pow((diag - centerSheen) * 5.6, 2.0));
    float band2 = exp(-pow((diag - centerSheen - 0.11) * 13.5, 2.0)) * 0.55;
    float fresnelRim = smoothstep(0.32, 0.5, abs(vUv.x - 0.5)) * 0.25;
    float glassGlow = (band1 + band2) * uSheenIntensity + fresnelRim * 0.055;

    // Gentle cool-white daylight reflection over OLED without washing out contrast
    vec3 finalRgb = mix(screenColor, vec3(0.96, 0.98, 1.0), clamp(glassGlow, 0.0, 0.23));

    gl_FragColor = vec4(finalRgb, cornerAlpha * uOpacity);
  }
`;

export type SmartphoneModelProps = {
  position: [number, number, number];
  rotation: [number, number, number];
  visibility: number;
  screenMix12: number;
  screenMix23: number;
  sheenPos: number;
  sheenIntensity: number;
  tap1Progress: number;
  tap2Progress: number;
  duellFocus: number;
  factsFocus: number;
};

export const SmartphoneModel: React.FC<SmartphoneModelProps> = ({
  position,
  rotation,
  visibility,
  screenMix12,
  screenMix23,
  sheenPos,
  sheenIntensity,
  tap1Progress,
  tap2Progress,
  duellFocus,
  factsFocus,
}) => {
  const [tex1, tex2, tex3] = useTexture([
    staticFile('assets/screen-1-problem.png'),
    staticFile('assets/screen-2-duell.png'),
    staticFile('assets/screen-3-aufloesung.png'),
  ]);

  useEffect(() => {
    [tex1, tex2, tex3].forEach((tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 16;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.needsUpdate = true;
    });
  }, [tex1, tex2, tex3]);

  const chassisGeometry = useMemo(() => {
    const shape = createRoundedRectShape(BODY_W, BODY_H, BODY_RADIUS);
    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: BODY_D - 0.024,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.011,
      bevelSegments: 7,
      curveSegments: 32,
    });
    geom.center();
    geom.computeVertexNormals();
    return geom;
  }, []);

  const bezelGeometry = useMemo(() => {
    const shape = createRoundedRectShape(BODY_W - 0.022, BODY_H - 0.022, BODY_RADIUS - 0.014);
    return new THREE.ShapeGeometry(shape, 28);
  }, []);

  const coverGlassGeometry = useMemo(() => {
    const shape = createRoundedRectShape(SCREEN_W + 0.012, SCREEN_H + 0.012, SCREEN_RADIUS + 0.005);
    return new THREE.ShapeGeometry(shape, 28);
  }, []);

  const backGlassGeometry = useMemo(() => {
    const shape = createRoundedRectShape(BODY_W - 0.036, BODY_H - 0.036, BODY_RADIUS - 0.02);
    return new THREE.ShapeGeometry(shape, 24);
  }, []);

  const cameraBumpGeometry = useMemo(() => {
    const shape = createRoundedRectShape(0.38, 0.4, 0.09);
    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.007,
      bevelSize: 0.007,
      bevelSegments: 4,
      curveSegments: 16,
    });
    geom.center();
    return geom;
  }, []);

  const screenMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: SCREEN_VERTEX_SHADER,
      fragmentShader: SCREEN_FRAGMENT_SHADER,
      transparent: true,
      toneMapped: false,
      uniforms: {
        uTex1: { value: tex1 },
        uTex2: { value: tex2 },
        uTex3: { value: tex3 },
        uMix12: { value: 0 },
        uMix23: { value: 0 },
        uSheenPos: { value: 0 },
        uSheenIntensity: { value: 0.09 },
        uOpacity: { value: 1 },
        uAspect: { value: SCREEN_ASPECT },
        uRadius: { value: SCREEN_RADIUS / SCREEN_H },
        uTap1: { value: 0 },
        uTap2: { value: 0 },
        uDuellFocus: { value: 0 },
        uFactsFocus: { value: 0 },
      },
    });
  }, [tex1, tex2, tex3]);

  // Synchronous deterministic uniform updates from current frame props
  screenMaterial.uniforms.uMix12.value = screenMix12;
  screenMaterial.uniforms.uMix23.value = screenMix23;
  screenMaterial.uniforms.uSheenPos.value = sheenPos;
  screenMaterial.uniforms.uSheenIntensity.value = sheenIntensity;
  screenMaterial.uniforms.uOpacity.value = visibility;
  screenMaterial.uniforms.uTap1.value = tap1Progress;
  screenMaterial.uniforms.uTap2.value = tap2Progress;
  screenMaterial.uniforms.uDuellFocus.value = duellFocus;
  screenMaterial.uniforms.uFactsFocus.value = factsFocus;

  useEffect(() => {
    return () => {
      chassisGeometry.dispose();
      bezelGeometry.dispose();
      coverGlassGeometry.dispose();
      backGlassGeometry.dispose();
      cameraBumpGeometry.dispose();
      screenMaterial.dispose();
    };
  }, [
    chassisGeometry,
    bezelGeometry,
    coverGlassGeometry,
    backGlassGeometry,
    cameraBumpGeometry,
    screenMaterial,
  ]);

  if (visibility <= 0.001) {
    return null;
  }

  const frontZ = BODY_D / 2;
  const backZ = -BODY_D / 2;

  return (
    <group position={position} rotation={rotation}>
      {/* Brushed slate-titanium unibody chassis */}
      <mesh geometry={chassisGeometry} castShadow receiveShadow>
        <meshStandardMaterial
          color={COLORS.chassis}
          metalness={0.82}
          roughness={0.24}
          envMapIntensity={1.22}
          transparent={visibility < 0.999}
          opacity={visibility}
        />
      </mesh>

      {/* Recessed front glass bezel */}
      <mesh geometry={bezelGeometry} position={[0, 0, frontZ + 0.001]}>
        <meshStandardMaterial
          color={COLORS.chassisBezel}
          metalness={0.18}
          roughness={0.14}
          envMapIntensity={0.85}
          transparent={visibility < 0.999}
          opacity={visibility}
        />
      </mesh>

      {/* Subtle top earpiece slit tucked strictly above the active UI screen */}
      <mesh position={[0, SCREEN_H / 2 + 0.026, frontZ + 0.002]}>
        <boxGeometry args={[0.16, 0.011, 0.002]} />
        <meshStandardMaterial
          color="#2a3345"
          metalness={0.4}
          roughness={0.5}
          transparent={visibility < 0.999}
          opacity={visibility}
        />
      </mesh>

      {/* Crisp real-screenshot OLED display plane */}
      <mesh position={[0, 0, frontZ + 0.0028]} material={screenMaterial}>
        <planeGeometry args={[SCREEN_W, SCREEN_H]} />
      </mesh>

      {/* Physical front cover glass catching soft studio Lightformer reflections */}
      <mesh geometry={coverGlassGeometry} position={[0, 0, frontZ + 0.0055]}>
        <meshPhysicalMaterial
          color="#ffffff"
          transparent
          opacity={0.06 * visibility}
          roughness={0.055}
          metalness={0.05}
          clearcoat={1}
          clearcoatRoughness={0.05}
          reflectivity={0.92}
          envMapIntensity={1.05}
          depthWrite={false}
        />
      </mesh>

      {/* Matte frosted back glass */}
      <mesh geometry={backGlassGeometry} position={[0, 0, backZ - 0.001]} rotation={[0, Math.PI, 0]}>
        <meshStandardMaterial
          color="#2c3649"
          metalness={0.28}
          roughness={0.48}
          envMapIntensity={0.75}
          transparent={visibility < 0.999}
          opacity={visibility}
        />
      </mesh>

      {/* Subtle rear camera island */}
      <mesh
        geometry={cameraBumpGeometry}
        position={[BODY_W * 0.23, BODY_H * 0.34, backZ - 0.014]}
      >
        <meshStandardMaterial
          color="#202838"
          metalness={0.65}
          roughness={0.28}
          transparent={visibility < 0.999}
          opacity={visibility}
        />
      </mesh>

      {/* Side hardware buttons — Right: Power button */}
      <mesh position={[BODY_W / 2 + 0.012, 0.24, 0]}>
        <boxGeometry args={[0.012, 0.26, 0.028]} />
        <meshStandardMaterial
          color={COLORS.chassisHighlight}
          metalness={0.86}
          roughness={0.22}
          transparent={visibility < 0.999}
          opacity={visibility}
        />
      </mesh>

      {/* Side hardware buttons — Left: Action + Volume Up + Volume Down */}
      <mesh position={[-BODY_W / 2 - 0.012, 0.52, 0]}>
        <boxGeometry args={[0.012, 0.095, 0.028]} />
        <meshStandardMaterial
          color={COLORS.chassisHighlight}
          metalness={0.86}
          roughness={0.22}
          transparent={visibility < 0.999}
          opacity={visibility}
        />
      </mesh>
      <mesh position={[-BODY_W / 2 - 0.012, 0.31, 0]}>
        <boxGeometry args={[0.012, 0.165, 0.028]} />
        <meshStandardMaterial
          color={COLORS.chassisHighlight}
          metalness={0.86}
          roughness={0.22}
          transparent={visibility < 0.999}
          opacity={visibility}
        />
      </mesh>
      <mesh position={[-BODY_W / 2 - 0.012, 0.09, 0]}>
        <boxGeometry args={[0.012, 0.165, 0.028]} />
        <meshStandardMaterial
          color={COLORS.chassisHighlight}
          metalness={0.86}
          roughness={0.22}
          transparent={visibility < 0.999}
          opacity={visibility}
        />
      </mesh>
    </group>
  );
};
