import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useTexture } from '@react-three/drei';
import { staticFile } from 'remotion';
import { COLORS } from '../design/tokens';
import { createRoundedRectShape, PHONE_METRICS } from './cardGeometry';
import { Feature1CauseChips3D } from './Feature1CauseChips3D';
import { Feature2DuelFlipCards3D } from './Feature2DuelFlipCards3D';
import { Feature3FactsExtrusion3D } from './Feature3FactsExtrusion3D';
import { SCREEN_ASSETS } from './screenLayout';

const SCREEN_ASPECT = PHONE_METRICS.screenAspect;
const SCREEN_H = PHONE_METRICS.screenH;
const SCREEN_W = PHONE_METRICS.screenW;
const BODY_W = PHONE_METRICS.bodyW;
const BODY_H = PHONE_METRICS.bodyH;
const BODY_D = PHONE_METRICS.bodyD;
const BODY_RADIUS = PHONE_METRICS.bodyRadius;
const SCREEN_RADIUS = PHONE_METRICS.screenRadius;

const SCREEN_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SCREEN_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTex1Offen;
  uniform sampler2D uTex1Gewaehlt;
  uniform sampler2D uTex2Blind;
  uniform sampler2D uTex2Aufgeloest;
  uniform sampler2D uTex3Aufloesung;

  uniform float uFeat1SelectMix;
  uniform float uMix12;
  uniform float uFeat2RevealMix;
  uniform float uMix23;

  uniform float uSheenPos;
  uniform float uSheenIntensity;
  uniform float uOpacity;
  uniform float uAspect;
  uniform float uRadius;

  varying vec2 vUv;

  float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + vec2(r);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    vec2 centered = (vUv - 0.5) * vec2(uAspect, 1.0);
    vec2 halfSize = vec2(uAspect * 0.5, 0.5);
    float dist = sdRoundedBox(centered, halfSize, uRadius);
    float cornerAlpha = 1.0 - smoothstep(-0.0025, 0.0025, dist);
    if (cornerAlpha < 0.001) discard;

    // Crisp native-iOS editorial vertical push-wipe (incoming cardstock screen glides up cleanly over outgoing screen — ZERO muddy text double-exposure!)
    vec3 c1 = mix(texture2D(uTex1Offen, vUv).rgb, texture2D(uTex1Gewaehlt, vUv).rgb, uFeat1SelectMix);
    vec3 c2Base = mix(texture2D(uTex2Blind, vUv).rgb, texture2D(uTex2Aufgeloest, vUv).rgb, uFeat2RevealMix);

    vec3 screenColor = c1;
    if (uMix12 > 0.001 && uMix12 < 0.999) {
      vec2 uv2In = clamp(vec2(vUv.x, vUv.y + (1.0 - uMix12)), 0.0, 1.0);
      vec3 c2In = mix(texture2D(uTex2Blind, uv2In).rgb, texture2D(uTex2Aufgeloest, uv2In).rgb, uFeat2RevealMix);
      float distAbove = vUv.y - uMix12;
      float seamShadow = (1.0 - smoothstep(0.0, 0.045, max(0.0, distAbove))) * 0.14;
      vec3 c1Dim = c1 * (1.0 - uMix12 * 0.06 - seamShadow);
      float edgeMask = smoothstep(-0.0018, 0.0018, distAbove);
      float hairline = exp(-pow(distAbove / 0.0016, 2.0)) * 0.18;
      screenColor = mix(c2In, c1Dim, edgeMask);
      // Linear RGB for #1a2233 slate ink
      screenColor = mix(screenColor, vec3(0.0103, 0.0160, 0.0331), hairline);
    } else if (uMix12 >= 0.999) {
      screenColor = c2Base;
    }

    if (uMix23 > 0.001 && uMix23 < 0.999) {
      vec2 uv3In = clamp(vec2(vUv.x, vUv.y + (1.0 - uMix23)), 0.0, 1.0);
      vec3 c3In = texture2D(uTex3Aufloesung, uv3In).rgb;
      float distAbove = vUv.y - uMix23;
      float seamShadow = (1.0 - smoothstep(0.0, 0.045, max(0.0, distAbove))) * 0.14;
      vec3 c2Dim = screenColor * (1.0 - uMix23 * 0.06 - seamShadow);
      float edgeMask = smoothstep(-0.0018, 0.0018, distAbove);
      float hairline = exp(-pow(distAbove / 0.0016, 2.0)) * 0.18;
      screenColor = mix(c3In, c2Dim, edgeMask);
      screenColor = mix(screenColor, vec3(0.0103, 0.0160, 0.0331), hairline);
    } else if (uMix23 >= 0.999) {
      screenColor = texture2D(uTex3Aufloesung, vUv).rgb;
    }

    // Subtle crisp architectural daylight window reflection across OLED glass (linear-encoded #f5faff)
    float diag = (vUv.x * 0.72 + (1.0 - vUv.y) * 0.52);
    float centerSheen = fract(uSheenPos) * 1.38 - 0.14;
    float band1 = exp(-pow((diag - centerSheen) * 6.2, 2.0));
    float band2 = exp(-pow((diag - centerSheen - 0.095) * 15.0, 2.0)) * 0.55;
    float fresnelRim = smoothstep(0.34, 0.5, abs(vUv.x - 0.5)) * 0.24;
    float glassGlow = (band1 + band2) * uSheenIntensity + fresnelRim * 0.055;

    vec3 finalRgb = mix(screenColor, vec3(0.913, 0.956, 1.0), clamp(glassGlow, 0.0, 0.18));

    gl_FragColor = vec4(finalRgb, cornerAlpha * uOpacity);
    #include <colorspace_fragment>
  }
`;

export type SmartphoneModelProps = {
  position: [number, number, number];
  rotation: [number, number, number];
  visibility: number;
  feat1SelectMix: number;
  screenMix12: number;
  feat2RevealMix: number;
  screenMix23: number;
  sheenPos: number;
  sheenIntensity: number;
};

export const SmartphoneModel: React.FC<SmartphoneModelProps> = ({
  position,
  rotation,
  visibility,
  feat1SelectMix,
  screenMix12,
  feat2RevealMix,
  screenMix23,
  sheenPos,
  sheenIntensity,
}) => {
  const [tex1Offen, tex1Gewaehlt, tex2Blind, tex2Aufgeloest, tex3Aufloesung] = useTexture([
    staticFile(SCREEN_ASSETS.feat1Offen),
    staticFile(SCREEN_ASSETS.feat1Gewaehlt),
    staticFile(SCREEN_ASSETS.feat2Blind),
    staticFile(SCREEN_ASSETS.feat2Aufgeloest),
    staticFile(SCREEN_ASSETS.feat3Aufloesung),
  ]);

  useEffect(() => {
    [tex1Offen, tex1Gewaehlt, tex2Blind, tex2Aufgeloest, tex3Aufloesung].forEach((tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 16;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.needsUpdate = true;
    });
  }, [tex1Offen, tex1Gewaehlt, tex2Blind, tex2Aufgeloest, tex3Aufloesung]);

  const chassisGeometry = useMemo(() => {
    const shape = createRoundedRectShape(BODY_W, BODY_H, BODY_RADIUS);
    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: BODY_D - 0.024,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.011,
      bevelSegments: 8,
      curveSegments: 36,
    });
    geom.center();
    geom.computeVertexNormals();
    return geom;
  }, []);

  const bezelGeometry = useMemo(() => {
    const shape = createRoundedRectShape(BODY_W - 0.022, BODY_H - 0.022, BODY_RADIUS - 0.014);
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
        uTex1Offen: { value: tex1Offen },
        uTex1Gewaehlt: { value: tex1Gewaehlt },
        uTex2Blind: { value: tex2Blind },
        uTex2Aufgeloest: { value: tex2Aufgeloest },
        uTex3Aufloesung: { value: tex3Aufloesung },
        uFeat1SelectMix: { value: 0 },
        uMix12: { value: 0 },
        uFeat2RevealMix: { value: 0 },
        uMix23: { value: 0 },
        uSheenPos: { value: 0 },
        uSheenIntensity: { value: 0.09 },
        uOpacity: { value: 1 },
        uAspect: { value: SCREEN_ASPECT },
        uRadius: { value: SCREEN_RADIUS / SCREEN_H },
      },
    });
  }, [tex1Offen, tex1Gewaehlt, tex2Blind, tex2Aufgeloest, tex3Aufloesung]);

  // Synchronous deterministic uniform updates
  screenMaterial.uniforms.uFeat1SelectMix.value = feat1SelectMix;
  screenMaterial.uniforms.uMix12.value = screenMix12;
  screenMaterial.uniforms.uFeat2RevealMix.value = feat2RevealMix;
  screenMaterial.uniforms.uMix23.value = screenMix23;
  screenMaterial.uniforms.uSheenPos.value = sheenPos;
  screenMaterial.uniforms.uSheenIntensity.value = sheenIntensity;
  screenMaterial.uniforms.uOpacity.value = visibility;

  useEffect(() => {
    return () => {
      chassisGeometry.dispose();
      bezelGeometry.dispose();
      backGlassGeometry.dispose();
      cameraBumpGeometry.dispose();
      screenMaterial.dispose();
    };
  }, [
    chassisGeometry,
    bezelGeometry,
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
          metalness={0.84}
          roughness={0.22}
          envMapIntensity={1.32}
          transparent={visibility < 0.999}
          opacity={visibility}
        />
      </mesh>

      {/* Recessed front glass bezel */}
      <mesh geometry={bezelGeometry} position={[0, 0, frontZ + 0.001]}>
        <meshStandardMaterial
          color={COLORS.chassisBezel}
          metalness={0.2}
          roughness={0.12}
          envMapIntensity={0.95}
          transparent={visibility < 0.999}
          opacity={visibility}
        />
      </mesh>

      {/* Subtle top earpiece slit tucked strictly above active UI screen */}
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

      {/* Crisp real-screenshot OLED display plane (carries exact architectural glass reflection sheen) */}
      <mesh position={[0, 0, frontZ + 0.0028]} material={screenMaterial}>
        <planeGeometry args={[SCREEN_W, SCREEN_H]} />
      </mesh>

      {/* Dynamic Peel-Out Tactile 3D Layer locked 1:1 over display glass (matches glass sheen at peel=0 -> 0 contrast pop!) */}
      <group position={[0, 0, PHONE_METRICS.glassSurfaceZ]}>
        <Feature1CauseChips3D
          texOffen={tex1Offen}
          screenMix12={screenMix12}
          sheenPos={sheenPos}
          sheenIntensity={sheenIntensity}
        />
        <Feature2DuelFlipCards3D
          texBlind={tex2Blind}
          texAufgeloest={tex2Aufgeloest}
          screenMix23={screenMix23}
          sheenPos={sheenPos}
          sheenIntensity={sheenIntensity}
        />
        <Feature3FactsExtrusion3D
          texAufloesung={tex3Aufloesung}
          sheenPos={sheenPos}
          sheenIntensity={sheenIntensity}
        />
      </group>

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

      {/* Side hardware buttons */}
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
