import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE, progress } from '../design/motion';
import { SCENES } from '../design/timeline';
import { COLORS, SPRINGS } from '../design/tokens';
import { createCardstockSlabGeometry, createRoundedFaceGeometry, PHONE_METRICS } from './cardGeometry';
import { paintPaperGrain, roundedRectPath, useCardCanvasTexture } from './cardTexture';
import { PeelCardMesh } from './PeelCardMesh';
import { rectToPhoneSpace, rectToWebGLUv, SCREEN_RECTS } from './screenLayout';

const QUOTE_DEPTH = 0.032; // ~2mm heavy ballot-cardstock evidence slip

// Authentic party bar colors matching screen-3-aufloesung-belege.png (ZERO muddy red->purple->blue shift!)
const BAR_GREEN_CAP = '#3e8f35'; // Grüne 5,5 Pkt. sculpted relief cap
const BAR_GREEN_SIDE = '#357c2d'; // Grüne 3D prism side walls
const BAR_SPD_CAP = '#e04c4a'; // SPD 6 Pkt. sculpted relief cap
const BAR_SPD_SIDE = '#c73a38'; // SPD 3D prism side walls

const BAR_CAP_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Seamless bar top-cap morph shader:
 * At uMix = 0 (flush at z=0), displays the LITERAL 1:1 flat screenshot pixels + exact OLED glass sheen
 * -> ZERO 1-frame color or contrast snap when extrusion starts or finishes!
 * As the bar rises out of the display (uMix: 0 -> 1), it smoothly blooms into the sculpted party-true
 * Grüne ("5,5 Pkt.") and SPD ("6 Pkt.") relief caps!
 */
const BAR_CAP_FRAG = /* glsl */ `
  uniform sampler2D uScreenTex;
  uniform sampler2D uBrandTex;
  uniform vec4 uScreenUvRect;
  uniform float uMix;
  uniform float uSheenPos;
  uniform float uSheenIntensity;
  varying vec2 vUv;

  void main() {
    vec2 screenUv = vec2(
      mix(uScreenUvRect.x, uScreenUvRect.y, vUv.x),
      mix(uScreenUvRect.z, uScreenUvRect.w, vUv.y)
    );
    vec3 flatCol = texture2D(uScreenTex, screenUv).rgb;
    float diag = (screenUv.x * 0.72 + (1.0 - screenUv.y) * 0.52);
    float centerSheen = fract(uSheenPos) * 1.38 - 0.14;
    float band1 = exp(-pow((diag - centerSheen) * 6.2, 2.0));
    float band2 = exp(-pow((diag - centerSheen - 0.095) * 15.0, 2.0)) * 0.55;
    float fresnelRim = smoothstep(0.34, 0.5, abs(screenUv.x - 0.5)) * 0.24;
    float glassGlow = (band1 + band2) * uSheenIntensity + fresnelRim * 0.055;
    flatCol = mix(flatCol, vec3(0.913, 0.956, 1.0), clamp(glassGlow, 0.0, 0.18));

    vec3 brandCol = texture2D(uBrandTex, vUv).rgb;
    vec3 col = mix(flatCol, brandCol, uMix);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

/**
 * Tight, soft Gaussian contact shadow strictly anchored around each extruded bar base
 * and clipped to the smartphone display glass (ZERO detached gray plates hitting text below!).
 */
const BAR_SHADOW_VERT = /* glsl */ `
  varying vec2 vPhoneXY;
  void main() {
    vPhoneXY = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BAR_SHADOW_FRAG = /* glsl */ `
  uniform vec2 uCenter;
  uniform vec2 uHalfSize;
  uniform float uBlur;
  uniform float uOpacity;
  uniform vec2 uScreenHalf;
  uniform float uScreenRadius;
  varying vec2 vPhoneXY;

  float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + vec2(r);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    float screenSd = sdRoundedBox(vPhoneXY, uScreenHalf, uScreenRadius);
    float screenMask = 1.0 - smoothstep(-0.008, 0.004, screenSd);
    if (screenMask < 0.005) discard;

    float sd = sdRoundedBox(vPhoneXY - uCenter, uHalfSize, min(uHalfSize.x, uHalfSize.y) * 0.35);
    float shadow = 1.0 - smoothstep(-uBlur * 0.25, uBlur, sd);
    shadow = shadow * shadow;
    float alpha = shadow * uOpacity * screenMask;
    if (alpha < 0.003) discard;

    gl_FragColor = vec4(0.0103, 0.0160, 0.0331, alpha);
    #include <colorspace_fragment>
  }
`;

const drawScoreCap = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bgColor: string,
  scoreText: string,
  seed: number,
) => {
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);
  paintPaperGrain(ctx, w, h, seed, 0.032);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.lineWidth = 5;
  roundedRectPath(ctx, 4, 4, w - 8, h - 8, 10);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.font = '800 50px "Bricolage Grotesque", sans-serif';
  ctx.fillText(scoreText, w / 2, h * 0.54);
};

export type Feature3FactsExtrusion3DProps = {
  texAufloesung: THREE.Texture;
  sheenPos: number;
  sheenIntensity: number;
};

/**
 * Feature 3 (14–18 s | Global Frames 840–1080) — Seamless 3D Extrusion & Peel-Out
 * ZERO neighbor fades, ZERO hue clashes, ZERO detached shadows:
 * 1. Both score bars start 1:1 pixel-identical to the flat bars on `screen-3-aufloesung-belege.png`,
 *    smoothly extruding in their real party colors (Grüne green "5,5 Pkt." & SPD red "6 Pkt.") with
 *    tight Gaussian contact shadows anchored strictly to each bar base.
 * 2. The real open `Belege & Programm` card peels cleanly out with generous white left margin
 *    (strictly right of the green vertical stripe!) and rolls smoothly back flush to z=0.
 */
export const Feature3FactsExtrusion3D: React.FC<Feature3FactsExtrusion3DProps> = ({
  texAufloesung,
  sheenPos,
  sheenIntensity,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const base = SCENES.feature3.from; // 840

  const leftBar = useMemo(() => rectToPhoneSpace(SCREEN_RECTS.feat3BarLeft), []);
  const rightBar = useMemo(() => rectToPhoneSpace(SCREEN_RECTS.feat3BarRight), []);
  const leftBarUv = useMemo(() => rectToWebGLUv(SCREEN_RECTS.feat3BarLeft), []);
  const rightBarUv = useMemo(() => rectToWebGLUv(SCREEN_RECTS.feat3BarRight), []);
  const quoteBox = useMemo(() => rectToPhoneSpace(SCREEN_RECTS.feat3QuoteCard), []);
  const quoteUv = useMemo(() => rectToWebGLUv(SCREEN_RECTS.feat3QuoteCard), []);

  const barH = leftBar.h;

  const leftBarGeom = useMemo(
    () => createCardstockSlabGeometry(leftBar.w, barH, 1.0, 0.01, 0.003),
    [leftBar.w, barH],
  );
  const leftCapGeom = useMemo(
    () => createRoundedFaceGeometry(leftBar.w - 0.004, barH - 0.004, 0.009),
    [leftBar.w, barH],
  );
  const rightBarGeom = useMemo(
    () => createCardstockSlabGeometry(rightBar.w, barH, 1.0, 0.01, 0.003),
    [rightBar.w, barH],
  );
  const rightCapGeom = useMemo(
    () => createRoundedFaceGeometry(rightBar.w - 0.004, barH - 0.004, 0.009),
    [rightBar.w, barH],
  );
  const leftBarTex = useCardCanvasTexture('feat3-bar-55-v4', 384, 120, (ctx, w, h) =>
    drawScoreCap(ctx, w, h, BAR_GREEN_CAP, '5,5 Pkt.', 601),
  );
  const rightBarTex = useCardCanvasTexture('feat3-bar-60-v4', 384, 120, (ctx, w, h) =>
    drawScoreCap(ctx, w, h, BAR_SPD_CAP, '6 Pkt.', 602),
  );

  const leftCapMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: BAR_CAP_VERT,
        fragmentShader: BAR_CAP_FRAG,
        toneMapped: false,
        uniforms: {
          uScreenTex: { value: texAufloesung },
          uBrandTex: { value: leftBarTex },
          uScreenUvRect: { value: new THREE.Vector4(...leftBarUv) },
          uMix: { value: 0 },
          uSheenPos: { value: 0 },
          uSheenIntensity: { value: 0 },
        },
      }),
    [texAufloesung, leftBarTex, leftBarUv],
  );

  const rightCapMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: BAR_CAP_VERT,
        fragmentShader: BAR_CAP_FRAG,
        toneMapped: false,
        uniforms: {
          uScreenTex: { value: texAufloesung },
          uBrandTex: { value: rightBarTex },
          uScreenUvRect: { value: new THREE.Vector4(...rightBarUv) },
          uMix: { value: 0 },
          uSheenPos: { value: 0 },
          uSheenIntensity: { value: 0 },
        },
      }),
    [texAufloesung, rightBarTex, rightBarUv],
  );

  const leftShadowMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: BAR_SHADOW_VERT,
        fragmentShader: BAR_SHADOW_FRAG,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        uniforms: {
          uCenter: { value: new THREE.Vector2(leftBar.cx, leftBar.cy) },
          uHalfSize: { value: new THREE.Vector2(leftBar.w / 2, barH / 2) },
          uBlur: { value: 0.04 },
          uOpacity: { value: 0 },
          uScreenHalf: { value: new THREE.Vector2(PHONE_METRICS.screenW / 2, PHONE_METRICS.screenH / 2) },
          uScreenRadius: { value: PHONE_METRICS.screenRadius },
        },
      }),
    [leftBar.cx, leftBar.cy, leftBar.w, barH],
  );

  const rightShadowMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: BAR_SHADOW_VERT,
        fragmentShader: BAR_SHADOW_FRAG,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        uniforms: {
          uCenter: { value: new THREE.Vector2(rightBar.cx, rightBar.cy) },
          uHalfSize: { value: new THREE.Vector2(rightBar.w / 2, barH / 2) },
          uBlur: { value: 0.04 },
          uOpacity: { value: 0 },
          uScreenHalf: { value: new THREE.Vector2(PHONE_METRICS.screenW / 2, PHONE_METRICS.screenH / 2) },
          uScreenRadius: { value: PHONE_METRICS.screenRadius },
        },
      }),
    [rightBar.cx, rightBar.cy, rightBar.w, barH],
  );

  useEffect(() => {
    return () => {
      leftBarGeom.dispose();
      leftCapGeom.dispose();
      rightBarGeom.dispose();
      rightCapGeom.dispose();
      leftCapMat.dispose();
      rightCapMat.dispose();
      leftShadowMat.dispose();
      rightShadowMat.dispose();
    };
  }, [
    leftBarGeom,
    leftCapGeom,
    rightBarGeom,
    rightCapGeom,
    leftCapMat,
    rightCapMat,
    leftShadowMat,
    rightShadowMat,
  ]);

  if (frame < base + 24 || frame > base + 239) {
    return null;
  }

  // Smooth full retraction down to z = 0 BEFORE unmount
  const barRetract = progress(frame, base + 196, base + 232, EASE.smooth);

  // Architectural zero-bounce extrusion
  const leftSpring = spring({
    frame: frame - (base + 28), // f=868
    fps,
    config: SPRINGS.float,
  });
  const rightSpring = spring({
    frame: frame - (base + 38), // f=878
    fps,
    config: SPRINGS.float,
  });

  const leftFactor = Math.max(0, leftSpring * (1 - barRetract));
  const rightFactor = Math.max(0, rightSpring * (1 - barRetract));
  const leftExtZ = leftFactor * 0.21;
  const rightExtZ = rightFactor * 0.36;

  // Seamless cap morph + exact OLED glass sheen match at z=0
  const leftBrandMix = Math.max(0, Math.min(1, leftFactor / 0.34));
  const rightBrandMix = Math.max(0, Math.min(1, rightFactor / 0.34));
  // Smooth side-wall fade-in/out right near z=0 so zero 1.5px bevel rim snaps on mount/unmount!
  const leftSideOpacity = Math.max(0, Math.min(1, leftFactor / 0.14));
  const rightSideOpacity = Math.max(0, Math.min(1, rightFactor / 0.14));
  leftCapMat.uniforms.uMix.value = leftBrandMix * leftBrandMix * (3 - 2 * leftBrandMix);
  rightCapMat.uniforms.uMix.value = rightBrandMix * rightBrandMix * (3 - 2 * rightBrandMix);
  leftCapMat.uniforms.uSheenPos.value = sheenPos;
  leftCapMat.uniforms.uSheenIntensity.value = sheenIntensity;
  rightCapMat.uniforms.uSheenPos.value = sheenPos;
  rightCapMat.uniforms.uSheenIntensity.value = sheenIntensity;

  // Tight soft bar-base contact shadows (short directional offset so shadow stays anchored at base!)
  leftShadowMat.uniforms.uCenter.value.set(
    leftBar.cx - leftExtZ * 0.08,
    leftBar.cy - leftExtZ * 0.11,
  );
  leftShadowMat.uniforms.uHalfSize.value.set(leftBar.w * 0.51, barH * 0.52);
  leftShadowMat.uniforms.uBlur.value = 0.024 + leftExtZ * 0.16;
  leftShadowMat.uniforms.uOpacity.value = Math.min(1, leftFactor) * 0.24;

  rightShadowMat.uniforms.uCenter.value.set(
    rightBar.cx - rightExtZ * 0.08,
    rightBar.cy - rightExtZ * 0.11,
  );
  rightShadowMat.uniforms.uHalfSize.value.set(rightBar.w * 0.51, barH * 0.52);
  rightShadowMat.uniforms.uBlur.value = 0.026 + rightExtZ * 0.15;
  rightShadowMat.uniforms.uOpacity.value = Math.min(1, rightFactor) * 0.28;

  // Creamy 56-frame bottom-to-top peel-out -> 1.40s hold -> smooth rigid flush peel-back (zero lens warp!)
  const quotePeelIn = progress(frame, base + 58, base + 114, EASE.smooth); // f=898..954
  const quotePeelOut = progress(frame, base + 196, base + 234, EASE.cinema); // f=1036..1074
  const quotePeel = Math.max(0, quotePeelIn * (1 - quotePeelOut));
  const quoteLiftZ = 0.22;
  const quotePitchX = -0.05 * quotePeel - Math.sin(quotePeel * Math.PI) * 0.04;
  const quoteDepthScaleZ = Math.max(0.02, Math.min(1, quotePeel * 4.5));
  // Smooth border ramp: zero border visible at z=0, crisp ink outline once visibly lifted!
  const quoteBorderStrength = Math.max(0, Math.min(1, (quotePeel - 0.05) / 0.28)) * 0.82;

  return (
    <group>
      {/* === 1A. LEFT SCORE BAR EXTRUSION (Real Grüne green — exact 5,5 bar footprint!) === */}
      {leftFactor > 0.005 && (
        <>
          <mesh position={[0, 0, 0.0007]} material={leftShadowMat} renderOrder={5}>
            <planeGeometry args={[PHONE_METRICS.screenW, PHONE_METRICS.screenH]} />
          </mesh>
          <group position={[leftBar.cx, leftBar.cy, 0]}>
            <mesh geometry={leftBarGeom} scale={[1, 1, Math.max(0.002, leftExtZ)]} renderOrder={9}>
              <meshStandardMaterial
                color={BAR_GREEN_SIDE}
                roughness={0.5}
                metalness={0.04}
                envMapIntensity={0.85}
                transparent={leftSideOpacity < 0.999}
                opacity={leftSideOpacity}
              />
            </mesh>
            <mesh
              geometry={leftCapGeom}
              position={[0, 0, leftExtZ + 0.0009]}
              material={leftCapMat}
              renderOrder={11}
            />
          </group>
        </>
      )}

      {/* === 1B. RIGHT SCORE BAR EXTRUSION (Real SPD red — exact 6 bar footprint!) === */}
      {rightFactor > 0.005 && (
        <>
          <mesh position={[0, 0, 0.0008]} material={rightShadowMat} renderOrder={5}>
            <planeGeometry args={[PHONE_METRICS.screenW, PHONE_METRICS.screenH]} />
          </mesh>
          <group position={[rightBar.cx, rightBar.cy, 0]}>
            <mesh geometry={rightBarGeom} scale={[1, 1, Math.max(0.002, rightExtZ)]} renderOrder={9}>
              <meshStandardMaterial
                color={BAR_SPD_SIDE}
                roughness={0.5}
                metalness={0.04}
                envMapIntensity={0.85}
                transparent={rightSideOpacity < 0.999}
                opacity={rightSideOpacity}
              />
            </mesh>
            <mesh
              geometry={rightCapGeom}
              position={[0, 0, rightExtZ + 0.0009]}
              material={rightCapMat}
              renderOrder={11}
            />
          </group>
        </>
      )}

      {/* === 2. REAL `BELEGE & PROGRAMM` CARD PEELING OUT & ROLLING FLUSH BACK (ZERO EDGE POP!) === */}
      {quotePeel > 0.003 && (
        <PeelCardMesh
          width={quoteBox.w}
          height={quoteBox.h}
          depth={QUOTE_DEPTH}
          cornerRadius={0.05}
          position={[quoteBox.cx, quoteBox.cy]}
          rotation={[quotePitchX, 0, 0]}
          scale={[1, 1, quoteDepthScaleZ]}
          peelProgress={quotePeel}
          peelDirection="bottom"
          curlAmplitude={0.072}
          liftZ={quoteLiftZ}
          frontTexture={texAufloesung}
          frontUvRect={quoteUv}
          edgeColor="#dde3ed"
          borderColor={COLORS.ink}
          borderStrength={quoteBorderStrength}
          opacity={1}
          showSlotShadow
          slotShadowCenter={[quoteBox.cx, quoteBox.cy]}
          slotShadowOpacity={1.08}
          sheenPos={sheenPos}
          sheenIntensity={sheenIntensity}
        />
      )}
    </group>
  );
};
