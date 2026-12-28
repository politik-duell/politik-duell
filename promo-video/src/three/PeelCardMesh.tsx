import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { PHONE_METRICS } from './cardGeometry';

export type PeelDirection = 'left' | 'right' | 'bottom' | 'top-left';

const PEEL_DIRECTION_VEC: Record<PeelDirection, [number, number]> = {
  left: [1, 0],
  right: [-1, 0],
  bottom: [0, 1],
  'top-left': [0.85, -0.52],
};

/**
 * Builds a subdivided 3D heavy ballot-cardstock slab (front + back + TRUE ROUNDED perimeter walls)
 * centered at z = 0 (front at +depth/2, back at -depth/2) so 180° flips pivot cleanly around center
 * and oblique corner angles have ZERO square corner spikes!
 */
const createSubdividedSlabGeometry = (
  w: number,
  h: number,
  depth: number,
  cornerRadiusNorm: number,
  segX = 28,
  segY = 16,
): THREE.BufferGeometry => {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const faceKinds: number[] = [];
  const indices: number[] = [];

  const pushVertex = (
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    u: number,
    v: number,
    kind: number,
  ): number => {
    const idx = positions.length / 3;
    positions.push(x, y, z);
    normals.push(nx, ny, nz);
    uvs.push(u, v);
    faceKinds.push(kind);
    return idx;
  };

  const stride = segX + 1;

  // 1) Front face (+Z)
  for (let iy = 0; iy <= segY; iy++) {
    const v = iy / segY;
    const y = (v - 0.5) * h;
    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX;
      const x = (u - 0.5) * w;
      pushVertex(x, y, depth / 2, 0, 0, 1, u, v, 0);
    }
  }
  for (let iy = 0; iy < segY; iy++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iy * stride + ix;
      indices.push(a, a + 1, a + stride + 1, a, a + stride + 1, a + stride);
    }
  }

  // 2) Back face (-Z, mirrored U so text reads left-to-right after 180° Y flip)
  const backStart = positions.length / 3;
  for (let iy = 0; iy <= segY; iy++) {
    const v = iy / segY;
    const y = (v - 0.5) * h;
    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX;
      const x = (u - 0.5) * w;
      pushVertex(x, y, -depth / 2, 0, 0, -1, 1 - u, v, 1);
    }
  }
  for (let iy = 0; iy < segY; iy++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = backStart + iy * stride + ix;
      indices.push(a, a + stride + 1, a + 1, a, a + stride, a + stride + 1);
    }
  }

  // 3) True rounded-rectangle thick cardstock perimeter wall (exact match to sdRoundedBox!)
  const hw = w / 2;
  const hh = h / 2;
  const r = Math.min(cornerRadiusNorm * Math.min(w, h), hw * 0.48, hh * 0.48);
  const perimeterPts: Array<{ x: number; y: number; nx: number; ny: number }> = [];

  const pushStraight = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    nx: number,
    ny: number,
    steps: number,
  ) => {
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      perimeterPts.push({
        x: x0 + (x1 - x0) * t,
        y: y0 + (y1 - y0) * t,
        nx,
        ny,
      });
    }
  };

  const pushArc = (cx: number, cy: number, a0: number, a1: number, steps: number) => {
    for (let i = 0; i < steps; i++) {
      const a = a0 + (a1 - a0) * (i / steps);
      const nx = Math.cos(a);
      const ny = Math.sin(a);
      perimeterPts.push({
        x: cx + nx * r,
        y: cy + ny * r,
        nx,
        ny,
      });
    }
  };

  const arcSteps = 6;
  // CCW perimeter loop: bottom -> BR arc -> right -> TR arc -> top -> TL arc -> left -> BL arc
  pushStraight(-hw + r, -hh, hw - r, -hh, 0, -1, segX);
  pushArc(hw - r, -hh + r, -Math.PI / 2, 0, arcSteps);
  pushStraight(hw, -hh + r, hw, hh - r, 1, 0, segY);
  pushArc(hw - r, hh - r, 0, Math.PI / 2, arcSteps);
  pushStraight(hw - r, hh, -hw + r, hh, 0, 1, segX);
  pushArc(-hw + r, hh - r, Math.PI / 2, Math.PI, arcSteps);
  pushStraight(-hw, hh - r, -hw, -hh + r, -1, 0, segY);
  pushArc(-hw + r, -hh + r, Math.PI, (3 * Math.PI) / 2, arcSteps);
  // Close loop cleanly
  if (perimeterPts.length > 0) {
    perimeterPts.push(perimeterPts[0]);
  }

  const wallBase = positions.length / 3;
  for (let i = 0; i < perimeterPts.length; i++) {
    const pt = perimeterPts[i];
    const u = pt.x / w + 0.5;
    const v = pt.y / h + 0.5;
    pushVertex(pt.x, pt.y, depth / 2, pt.nx, pt.ny, 0, u, v, 2);
    pushVertex(pt.x, pt.y, -depth / 2, pt.nx, pt.ny, 0, u, v, 2);
  }
  for (let i = 0; i < perimeterPts.length - 1; i++) {
    const a = wallBase + i * 2;
    indices.push(a, a + 1, a + 3, a, a + 3, a + 2);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setAttribute('aFaceKind', new THREE.Float32BufferAttribute(faceKinds, 1));
  geom.setIndex(indices);
  return geom;
};

/**
 * Vertex shader applies ONLY the dynamic local cardstock peel-curl wave during active peeling
 * (when uPeel in (0, 1)). Once peeled (uPeel = 1), local Z offset cleanly becomes 0 so
 * outer group world-space liftZ & 180° Y-flip rotate strictly in front of the display glass!
 */
const PEEL_VERT = /* glsl */ `
  attribute float aFaceKind;

  uniform float uPeel;
  uniform float uCurlAmp;
  uniform float uCurlSign;
  uniform float uPeelLagZ;
  uniform vec2 uPeelDir;
  uniform vec2 uCardSize;
  uniform float uCardPosY;
  uniform float uCardScaleY;

  varying vec2 vLocalUv;
  varying float vFaceKind;
  varying vec3 vWorldNormal;
  varying float vBendFactor;
  varying float vPhoneY;

  float evalPeelS(vec2 normUv) {
    vec2 centered = normUv - 0.5;
    vec2 dir = normalize(uPeelDir);
    float proj = dot(centered, dir);
    float halfSpan = 0.5 * (abs(dir.x) + abs(dir.y));
    return clamp((proj + halfSpan) / max(halfSpan * 2.0, 0.0001), 0.0, 1.0);
  }

  // Smooth traveling cardstock peel wave:
  // Leading edge (s=0) lifts & curls gracefully ahead while trailing edge (s=1) follows cleanly,
  // relaxing smoothly into a flat, rigid heavy cardstock slab as uPeel -> 1.0!
  float evalLocalZ(float s) {
    if (uPeel <= 0.001 || uPeel >= 0.999) return 0.0;
    // Wider, softer peel transition window (0.64) for visibly fluid paper-peel wave!
    float localLift = smoothstep(0.0, 0.64, uPeel * 1.62 - s * 0.62);
    float meanLift = smoothstep(0.0, 0.64, uPeel * 1.62 - 0.31);
    float settleFlatten = 1.0 - smoothstep(0.68, 1.0, uPeel);
    float curl = sin(localLift * 3.14159265) * settleFlatten * uCurlAmp;
    return ((localLift - meanLift) * uPeelLagZ + curl) * uCurlSign;
  }

  void main() {
    vec2 canonUv = vec2(position.x / uCardSize.x + 0.5, position.y / uCardSize.y + 0.5);
    float s = evalPeelS(canonUv);
    float zOff = evalLocalZ(s);

    float eps = 0.015;
    float dzds = (evalLocalZ(min(1.0, s + eps)) - evalLocalZ(max(0.0, s - eps))) / (2.0 * eps);
    vec2 dir = normalize(uPeelDir);
    float axisLen = max(abs(dir.x) * uCardSize.x + abs(dir.y) * uCardSize.y, 0.05);
    float slope = dzds / axisLen;

    float localLift = smoothstep(0.0, 0.64, uPeel * 1.62 - s * 0.62);
    float settleFlatten = 1.0 - smoothstep(0.68, 1.0, uPeel);
    float bendBell = sin(localLift * 3.14159265) * settleFlatten;

    vec3 pos = position;
    pos.z += zOff;
    pos.xy += dir * (bendBell * uCurlAmp * 0.22);

    vec3 bentNormal = normal;
    if (aFaceKind < 1.5) {
      float signZ = aFaceKind < 0.5 ? 1.0 : -1.0;
      bentNormal = normalize(vec3(-dir.x * slope * signZ, -dir.y * slope * signZ, signZ));
    }

    vLocalUv = uv;
    vFaceKind = aFaceKind;
    vWorldNormal = normalize(mat3(modelMatrix) * bentNormal);
    vBendFactor = bendBell;
    vPhoneY = uCardPosY + pos.y * uCardScaleY;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const PEEL_FRAG = /* glsl */ `
  uniform sampler2D uFrontTex;
  uniform sampler2D uFrontAltTex;
  uniform sampler2D uBackTex;
  uniform vec4 uFrontUvRect;
  uniform vec4 uFrontAltUvRect;
  uniform vec4 uBackUvRect;
  uniform float uFrontAltMix;
  uniform float uHasBackTex;
  uniform float uBackAspect;
  uniform float uPaperSelectMix;
  uniform vec3 uEdgeColor;
  uniform float uCornerRadius;
  uniform float uAspect;
  uniform float uPeel;
  uniform float uOpacity;
  uniform float uPressShade;
  uniform float uBorderStrength;
  uniform vec3 uBorderColor;
  uniform float uClipBottomY;
  uniform float uWipeDim;
  uniform float uSheenPos;
  uniform float uSheenIntensity;

  varying vec2 vLocalUv;
  varying float vFaceKind;
  varying vec3 vWorldNormal;
  varying float vBendFactor;
  varying float vPhoneY;

  float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + vec2(r);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  vec2 mapSubRect(vec2 uv, vec4 rect) {
    return vec2(mix(rect.x, rect.y, uv.x), mix(rect.z, rect.w, uv.y));
  }

  void main() {
    vec3 n = normalize(vWorldNormal);
    vec3 keyDir = normalize(vec3(0.42, 0.64, 0.78));
    vec3 fillDir = normalize(vec3(-0.68, 0.28, 0.52));
    float keyDiff = max(dot(n, keyDir), 0.0);
    float fillDiff = max(dot(n, fillDir), 0.0);

    // Solid ~2mm heavy Stimmzettel-Karton perimeter rim catching warm studio key + cool fill + crisp catchlight
    if (vFaceKind > 1.5) {
      float edgeLight = 0.62 + keyDiff * 0.44 + fillDiff * 0.20;
      gl_FragColor = vec4(clamp(uEdgeColor * edgeLight, 0.0, 1.0), uOpacity);
      #include <colorspace_fragment>
      return;
    }

    vec2 p = (vLocalUv - 0.5) * vec2(uAspect, 1.0);
    vec2 halfB = vec2(uAspect * 0.5, 0.5);
    float rad = uCornerRadius * min(uAspect, 1.0);
    float sd = sdRoundedBox(p, halfB, rad);
    float cornerAlpha = 1.0 - smoothstep(-0.004, 0.004, sd);
    if (cornerAlpha < 0.01) discard;

    // Sample screen UV unconditionally before branches to avoid ANGLE mipmap derivative hairlines!
    vec2 uvA = mapSubRect(vLocalUv, uFrontUvRect);
    vec3 cA = texture2D(uFrontTex, uvA).rgb;
    vec2 uvB = mapSubRect(vLocalUv, uFrontAltUvRect);
    vec3 cB = texture2D(uFrontAltTex, uvB).rgb;

    // Aspect-preserving contain fit inside crisp ballot cardstock padding (tighter padding -> larger readable text!)
    vec2 pad = vec2(0.018, 0.024);
    vec2 innerUv = (vLocalUv - pad) / (vec2(1.0) - pad * 2.0);
    float innerAspect = (uAspect * (1.0 - pad.x * 2.0)) / (1.0 - pad.y * 2.0);
    vec2 fitUv = innerUv;
    if (innerAspect > uBackAspect) {
      float scaleX = innerAspect / max(uBackAspect, 0.01);
      fitUv.x = (innerUv.x - 0.5) * scaleX + 0.5;
    } else {
      float scaleY = uBackAspect / max(innerAspect, 0.01);
      fitUv.y = (innerUv.y - 0.5) * scaleY + 0.5;
    }
    vec2 uvBack = mapSubRect(clamp(fitUv, 0.0, 1.0), uBackUvRect);
    vec3 backSample = texture2D(uBackTex, uvBack).rgb;
    bool insideBack = fitUv.x >= 0.0 && fitUv.x <= 1.0 && fitUv.y >= 0.0 && fitUv.y <= 1.0;

    vec3 baseCol;
    if (vFaceKind < 0.5) {
      baseCol = uFrontAltMix > 0.001 ? mix(cA, cB, uFrontAltMix) : cA;
      // Exact linear-space glass sheen match at uPeel=0 -> ZERO 1-frame contrast pop when peeling off OLED!
      float glassMatch = 1.0 - smoothstep(0.0, 0.28, uPeel);
      if (glassMatch > 0.001) {
        float diag = (uvA.x * 0.72 + (1.0 - uvA.y) * 0.52);
        float centerSheen = fract(uSheenPos) * 1.38 - 0.14;
        float band1 = exp(-pow((diag - centerSheen) * 6.2, 2.0));
        float band2 = exp(-pow((diag - centerSheen - 0.095) * 15.0, 2.0)) * 0.55;
        float fresnelRim = smoothstep(0.34, 0.5, abs(uvA.x - 0.5)) * 0.24;
        float glassGlow = (band1 + band2) * uSheenIntensity + fresnelRim * 0.055;
        baseCol = mix(baseCol, vec3(0.913, 0.956, 1.0), clamp(glassGlow, 0.0, 0.18) * glassMatch);
      }
      // Crisp paper-only Hellblau (#e4ebfb linear = 0.7758, 0.8308, 0.9647) keeping #1a2233 ink 100% sharp!
      if (uPaperSelectMix > 0.001) {
        float lum = dot(baseCol, vec3(0.2126, 0.7152, 0.0722));
        float paperMask = smoothstep(0.35, 0.72, lum);
        vec3 hellblauLin = vec3(0.7758, 0.8308, 0.9647);
        baseCol = mix(baseCol, baseCol * hellblauLin, paperMask * uPaperSelectMix);
      }
    } else {
      if (uHasBackTex > 0.5) {
        baseCol = insideBack ? backSample : vec3(1.0, 1.0, 1.0);
      } else {
        baseCol = vec3(0.956, 0.973, 1.0);
      }
    }

    // Crisp editorial paper-white fidelity: exact 1.0 OLED match at uPeel=0 -> realistic linear studio shading as card lifts!
    float shadedLight = 0.86 + keyDiff * 0.16 + fillDiff * 0.05;
    float liftShadeMix = smoothstep(0.0, 0.26, uPeel);
    float paperLight = mix(1.0, shadedLight, liftShadeMix);
    float curlSheen = vBendFactor * max(dot(n, normalize(vec3(0.25, 0.5, 0.9))), 0.0) * 0.055;
    vec3 litCol = baseCol * paperLight + vec3(curlSheen);

    // Subtle tactile darkening on embossed button depression
    litCol *= (1.0 - uPressShade * 0.11);

    // Crisp editorial cardstock rim border once lifted off glass
    if (uBorderStrength > 0.001) {
      float rim = smoothstep(-0.020, -0.004, sd) * (1.0 - smoothstep(-0.001, 0.004, sd));
      litCol = mix(litCol, uBorderColor, rim * uBorderStrength);
    }

    // Sub-pixel lockstep clipping behind incoming vertical screen push-wipe
    if (uClipBottomY > -5.0) {
      float distAboveSeam = vPhoneY - uClipBottomY;
      float wipeKeep = smoothstep(-0.004, 0.004, distAboveSeam);
      if (wipeKeep < 0.01) discard;
      float seamShadow = (1.0 - smoothstep(0.0, 0.10, max(0.0, distAboveSeam))) * 0.14;
      litCol *= (1.0 - uWipeDim * 0.06 - seamShadow);
      cornerAlpha *= wipeKeep;
    }

    gl_FragColor = vec4(clamp(litCol, 0.0, 1.0), cornerAlpha * uOpacity);
    #include <colorspace_fragment>
  }
`;

/**
 * Recessed display-slot cavity shader: cleanly replaces the peeled UI region underneath with
 * a recessed paper-slate socket + subtle top-left inner shadow so there is ZERO double-text ghosting!
 */
const SLOT_CAVITY_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SLOT_CAVITY_FRAG = /* glsl */ `
  uniform float uAspect;
  uniform float uRadius;
  uniform float uOpacity;
  varying vec2 vUv;

  float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + vec2(r);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
    vec2 halfB = vec2(uAspect * 0.5, 0.5);
    float rad = uRadius * min(uAspect, 1.0);
    float sd = sdRoundedBox(p, halfB, rad);
    float mask = 1.0 - smoothstep(-0.004, 0.004, sd);
    if (mask < 0.01) discard;

    // Refined clean bright editorial paper socket (#eef2f8 linear = 0.855, 0.888, 0.940) with subtle inner bevel!
    float innerShadow = smoothstep(-0.055, 0.0, sd) * 0.085;
    float topRightShade = (smoothstep(0.55, 1.0, vUv.y) + smoothstep(0.65, 1.0, vUv.x)) * 0.03;
    vec3 socketCol = vec3(0.855, 0.888, 0.940) - vec3(innerShadow + topRightShade);

    // Subtle clean hairline outline marking the exact UI slot (#cfd7e4 linear)
    float border = smoothstep(-0.012, -0.003, sd) * (1.0 - smoothstep(-0.001, 0.004, sd));
    socketCol = mix(socketCol, vec3(0.624, 0.679, 0.776), border * 0.78);

    gl_FragColor = vec4(clamp(socketCol, 0.0, 1.0), mask * uOpacity);
    #include <colorspace_fragment>
  }
`;

/**
 * Glass-clipped Gaussian shadow shader: renders ultra-soft, physically believable slate-ink shadows
 * strictly clipped to the smartphone display glass bounds so shadows NEVER float in empty air!
 */
const GLASS_SHADOW_VERT = /* glsl */ `
  varying vec2 vPhoneXY;
  void main() {
    vec4 phonePos = vec4(position, 1.0);
    // Plane spans the entire phone display glass in local space!
    vPhoneXY = phonePos.xy;
    gl_Position = projectionMatrix * modelViewMatrix * phonePos;
  }
`;

const GLASS_SHADOW_FRAG = /* glsl */ `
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
    // Strictly clip shadow to smartphone display glass rounded rectangle!
    float screenSd = sdRoundedBox(vPhoneXY, uScreenHalf, uScreenRadius);
    float screenMask = 1.0 - smoothstep(-0.008, 0.004, screenSd);
    if (screenMask < 0.005) discard;

    // Ultra-smooth Gaussian rounded-box shadow falloff
    float sd = sdRoundedBox(vPhoneXY - uCenter, uHalfSize, min(uHalfSize.x, uHalfSize.y) * 0.25);
    float shadow = 1.0 - smoothstep(-uBlur * 0.35, uBlur, sd);
    // Smooth quadratic tail for realistic studio softbox penumbra
    shadow = shadow * shadow;

    float alpha = shadow * uOpacity * screenMask;
    if (alpha < 0.003) discard;

    // Cool editorial slate-ink shadow (#1a2233 linear = 0.0103, 0.0160, 0.0331)
    gl_FragColor = vec4(0.0103, 0.0160, 0.0331, alpha);
    #include <colorspace_fragment>
  }
`;

export type PeelCardMeshProps = {
  width: number;
  height: number;
  depth?: number;
  cornerRadius?: number;
  /** X, Y position in phone-local space (Z is controlled via liftZ so 180° flips stay in front!) */
  position?: [number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
  /** Peel progression 0 (flush in screenshot) -> 1 (fully detached rigid cardstock) */
  peelProgress: number;
  peelDirection?: PeelDirection;
  curlAmplitude?: number;
  /** Flip to -1 when the card is rotated 180° around Y so peel curl still lifts away from glass */
  curlSign?: number;
  /** World/phone-local Z height in front of display glass (strictly positive!) */
  liftZ: number;
  frontTexture: THREE.Texture;
  frontUvRect: [number, number, number, number];
  frontAltTexture?: THREE.Texture;
  frontAltUvRect?: [number, number, number, number];
  frontAltMix?: number;
  backTexture?: THREE.Texture;
  backUvRect?: [number, number, number, number];
  /** Natural width/height aspect ratio of the back UV sub-rect (for distortion-free contain fit) */
  backAspect?: number;
  /** Smoothly tints bright white cardstock pixels into #e4ebfb while keeping ink 100% crisp */
  paperSelectMix?: number;
  edgeColor?: string;
  borderColor?: string;
  borderStrength?: number;
  pressShade?: number;
  opacity?: number;
  showSlotShadow?: boolean;
  slotShadowCenter?: [number, number];
  slotShadowOpacity?: number;
  shadowFlipWidth?: number;
  /** Clips flush-seated card below phone-local Y in exact lockstep with incoming screen push-wipe */
  clipBelowPhoneY?: number;
  /** Subtle dimming applied to outgoing screen behind incoming vertical push-wipe (0..1) */
  wipeDim?: number;
  /** Current display glass sheen position & intensity so peel=0 matches OLED reflection to 0/255! */
  sheenPos?: number;
  sheenIntensity?: number;
  children?: React.ReactNode;
};

export const PeelCardMesh: React.FC<PeelCardMeshProps> = ({
  width,
  height,
  depth = 0.032,
  cornerRadius = 0.08,
  position = [0, 0],
  rotation = [0, 0, 0],
  scale = [1, 1, 1],
  peelProgress,
  peelDirection = 'left',
  curlAmplitude = 0.072,
  curlSign = 1,
  liftZ,
  frontTexture,
  frontUvRect,
  frontAltTexture,
  frontAltUvRect,
  frontAltMix = 0,
  backTexture,
  backUvRect,
  backAspect,
  paperSelectMix = 0,
  edgeColor = '#dce2ec',
  borderColor = '#1a2233',
  borderStrength = 0,
  pressShade = 0,
  opacity = 1,
  showSlotShadow = true,
  slotShadowCenter,
  slotShadowOpacity = 1,
  shadowFlipWidth = 1,
  clipBelowPhoneY = -10,
  wipeDim = 0,
  sheenPos = 0,
  sheenIntensity = 0,
  children,
}) => {
  const geometry = useMemo(
    () => createSubdividedSlabGeometry(width, height, depth, cornerRadius, 28, 16),
    [width, height, depth, cornerRadius],
  );

  const material = useMemo(() => {
    const dir = PEEL_DIRECTION_VEC[peelDirection];
    return new THREE.ShaderMaterial({
      vertexShader: PEEL_VERT,
      fragmentShader: PEEL_FRAG,
      transparent: true,
      toneMapped: false,
      uniforms: {
        uPeel: { value: 0 },
        uCurlAmp: { value: curlAmplitude },
        uCurlSign: { value: curlSign },
        uPeelLagZ: { value: 0.065 },
        uPeelDir: { value: new THREE.Vector2(dir[0], dir[1]) },
        uCardSize: { value: new THREE.Vector2(width, height) },
        uCardPosY: { value: position[1] },
        uCardScaleY: { value: scale[1] },
        uFrontTex: { value: frontTexture },
        uFrontAltTex: { value: frontAltTexture ?? frontTexture },
        uBackTex: { value: backTexture ?? frontTexture },
        uFrontUvRect: { value: new THREE.Vector4(...frontUvRect) },
        uFrontAltUvRect: { value: new THREE.Vector4(...(frontAltUvRect ?? frontUvRect)) },
        uBackUvRect: { value: new THREE.Vector4(...(backUvRect ?? [0, 1, 0, 1])) },
        uFrontAltMix: { value: 0 },
        uHasBackTex: { value: backTexture ? 1 : 0 },
        uBackAspect: { value: backAspect ?? width / height },
        uPaperSelectMix: { value: 0 },
        uEdgeColor: { value: new THREE.Color(edgeColor) },
        uCornerRadius: { value: cornerRadius },
        uAspect: { value: width / height },
        uOpacity: { value: 1 },
        uPressShade: { value: 0 },
        uBorderStrength: { value: 0 },
        uBorderColor: { value: new THREE.Color(borderColor) },
        uClipBottomY: { value: -10 },
        uWipeDim: { value: 0 },
        uSheenPos: { value: 0 },
        uSheenIntensity: { value: 0 },
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height, peelDirection, frontTexture, frontAltTexture, backTexture]);

  const slotMat = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: SLOT_CAVITY_VERT,
      fragmentShader: SLOT_CAVITY_FRAG,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      uniforms: {
        uAspect: { value: width / height },
        uRadius: { value: cornerRadius },
        uOpacity: { value: 0 },
      },
    });
  }, [width, height, cornerRadius]);

  const penumbraMat = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: GLASS_SHADOW_VERT,
      fragmentShader: GLASS_SHADOW_FRAG,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      uniforms: {
        uCenter: { value: new THREE.Vector2(0, 0) },
        uHalfSize: { value: new THREE.Vector2(0.2, 0.2) },
        uBlur: { value: 0.14 },
        uOpacity: { value: 0 },
        uScreenHalf: { value: new THREE.Vector2(PHONE_METRICS.screenW / 2, PHONE_METRICS.screenH / 2) },
        uScreenRadius: { value: PHONE_METRICS.screenRadius },
      },
    });
  }, []);

  const contactMat = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: GLASS_SHADOW_VERT,
      fragmentShader: GLASS_SHADOW_FRAG,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      uniforms: {
        uCenter: { value: new THREE.Vector2(0, 0) },
        uHalfSize: { value: new THREE.Vector2(0.2, 0.2) },
        uBlur: { value: 0.05 },
        uOpacity: { value: 0 },
        uScreenHalf: { value: new THREE.Vector2(PHONE_METRICS.screenW / 2, PHONE_METRICS.screenH / 2) },
        uScreenRadius: { value: PHONE_METRICS.screenRadius },
      },
    });
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
      slotMat.dispose();
      penumbraMat.dispose();
      contactMat.dispose();
    };
  }, [geometry, material, slotMat, penumbraMat, contactMat]);

  // Smoothly couple Z-elevation to the exact peel wave (cubic Hermite ease, zero early clamp snap!)
  const p = Math.max(0, Math.min(1, peelProgress));
  const peelLiftFactor = p * p * (3 - 2 * p);
  const currentLiftZ = liftZ * peelLiftFactor;

  material.uniforms.uPeel.value = peelProgress;
  material.uniforms.uCurlAmp.value = curlAmplitude;
  material.uniforms.uCurlSign.value = curlSign;
  material.uniforms.uPeelLagZ.value = Math.min(0.08, liftZ * 0.48);
  material.uniforms.uFrontUvRect.value.set(...frontUvRect);
  if (frontAltUvRect) material.uniforms.uFrontAltUvRect.value.set(...frontAltUvRect);
  if (backUvRect) material.uniforms.uBackUvRect.value.set(...backUvRect);
  material.uniforms.uFrontAltMix.value = frontAltMix;
  material.uniforms.uHasBackTex.value = backTexture ? 1 : 0;
  material.uniforms.uBackAspect.value = backAspect ?? width / height;
  material.uniforms.uPaperSelectMix.value = paperSelectMix;
  material.uniforms.uEdgeColor.value.set(edgeColor);
  material.uniforms.uOpacity.value = opacity;
  material.uniforms.uPressShade.value = pressShade;
  material.uniforms.uBorderStrength.value = borderStrength;
  material.uniforms.uBorderColor.value.set(borderColor);
  material.uniforms.uCardPosY.value = position[1];
  material.uniforms.uCardScaleY.value = scale[1];
  material.uniforms.uClipBottomY.value = clipBelowPhoneY;
  material.uniforms.uWipeDim.value = wipeDim;
  material.uniforms.uSheenPos.value = sheenPos;
  material.uniforms.uSheenIntensity.value = sheenIntensity;

  // Recessed UI slot socket becomes 100% OPAQUE cleanly as card lifts so ZERO old text bleeds through,
  // and vanishes cleanly under the card before touchdown (peelLiftFactor < 0.08 -> 0 opacity!)
  const slotLift = Math.max(0, Math.min(1, (peelLiftFactor - 0.08) / 0.16));
  const slotAlpha = opacity * slotLift;
  slotMat.uniforms.uOpacity.value = slotAlpha;

  // Dual-layer glass-clipped studio shadows
  const halfW = (width * scale[0] * shadowFlipWidth) / 2;
  const halfH = (height * scale[1]) / 2;

  penumbraMat.uniforms.uCenter.value.set(
    position[0] - currentLiftZ * 0.24,
    position[1] - currentLiftZ * 0.28,
  );
  penumbraMat.uniforms.uHalfSize.value.set(halfW * 0.96, halfH * 0.96);
  penumbraMat.uniforms.uBlur.value = 0.085 + currentLiftZ * 0.65;
  penumbraMat.uniforms.uOpacity.value =
    opacity *
    slotShadowOpacity *
    Math.min(1, peelProgress * 1.4) *
    Math.min(0.32, 0.14 + currentLiftZ * 0.72);

  contactMat.uniforms.uCenter.value.set(
    position[0] - currentLiftZ * 0.05,
    position[1] - currentLiftZ * 0.06,
  );
  contactMat.uniforms.uHalfSize.value.set(halfW * 0.98, halfH * 0.98);
  contactMat.uniforms.uBlur.value = 0.028 + currentLiftZ * 0.14;
  contactMat.uniforms.uOpacity.value =
    opacity *
    slotShadowOpacity *
    Math.min(1, peelProgress * 1.8) *
    Math.max(0.06, 0.30 - currentLiftZ * 0.72);

  if (opacity <= 0.004) {
    return null;
  }

  return (
    <group>
      {showSlotShadow && (
        <>
          {/* Clean recessed paper socket strictly inside the card's exact display origin (zero spill onto neighbors!) */}
          {slotShadowCenter && slotAlpha > 0.01 && (
            <mesh
              position={[slotShadowCenter[0], slotShadowCenter[1], 0.0004]}
              material={slotMat}
              renderOrder={2}
            >
              <planeGeometry args={[width * 1.002, height * 1.002]} />
            </mesh>
          )}

          {/* Soft studio penumbra shadow clipped strictly to smartphone display glass */}
          <mesh position={[0, 0, 0.0008]} material={penumbraMat} renderOrder={4}>
            <planeGeometry args={[PHONE_METRICS.screenW, PHONE_METRICS.screenH]} />
          </mesh>

          {/* Tight dark ambient-occlusion contact shadow clipped strictly to display glass */}
          <mesh position={[0, 0, 0.001]} material={contactMat} renderOrder={5}>
            <planeGeometry args={[PHONE_METRICS.screenW, PHONE_METRICS.screenH]} />
          </mesh>
        </>
      )}

      {/* World/phone-local Z-lift applied BEFORE rotation; scaled depth keeps front face flush at peel=0 (0px parallax!) */}
      <group
        position={[position[0], position[1], currentLiftZ + (depth * scale[2]) / 2]}
        rotation={rotation}
        scale={scale}
      >
        <mesh geometry={geometry} material={material} renderOrder={12} />
        {children}
      </group>
    </group>
  );
};
