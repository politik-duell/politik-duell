import { EASE, progress } from '../design/motion';

export type StudioPose = {
  camPos: [number, number, number];
  camLookAt: [number, number, number];
  phonePos: [number, number, number];
  phoneRot: [number, number, number];
  /** Overall visibility of phone (0..1) */
  phoneVisibility: number;
  /** Screen crossfade 1 -> 2 (0..1) */
  screenMix12: number;
  /** Screen crossfade 2 -> 3 (0..1) */
  screenMix23: number;
  /** Subtle diagonal studio glass reflection position */
  sheenPos: number;
  /** Subtle diagonal glass reflection intensity */
  sheenIntensity: number;
  /** Contact shadow opacity under the phone (0..1) */
  shadowOpacity: number;
  /** Subtle authentic tap-ripple progress on Feature 1 checked cause #1 (0..1) */
  tap1Progress: number;
  /** Subtle authentic tap-ripple progress on Feature 1 checked cause #2 (0..1) */
  tap2Progress: number;
  /** Subtle editorial focus glow on Feature 2 Blind-Duell card (0..1) */
  duellFocus: number;
  /** Subtle editorial focus glow on Feature 3 6-Punkte & Programmzitat block (0..1) */
  factsFocus: number;
};

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/**
 * Instagram-Reel-calibrated deterministic 3D camera + smartphone choreography (1320f @ 60fps).
 *
 * Key upgrades for Reels thumb-stop & readability:
 * - Intimate Apple-/Linear-style closer framing (phone fills ~68–76% width)
 * - Fast, confident 3D hero sweep-in right after the ballot card (no dead air)
 * - Dynamic opposite-side 3D orbit with specular glass sweep in Scene 3
 * - Razor-sharp dead-on Front Focus push-in on Scene 4 ("6 Punkte & Programmzitat")
 * - Core UI kept cleanly inside Instagram Reels Safe Zones
 */
export const getStudioPose = (frame: number): StudioPose => {
  // Ultra-subtle organic micro-levitation while settled
  const breath = Math.sin((frame / 60) * 1.25) * 0.015;

  // --- Non-linear segment transitions ---
  // 1) Dynamic 3D hero sweep-in (starts right as ballot card lifts away at f=114)
  const tIntroIn = progress(frame, 114, 224, EASE.glide);

  // 2) Feature 1 intimate close-up push-in (f=236..316) + calm editorial drift (f=316..524)
  const tFeat1Push = progress(frame, 236, 316, EASE.out);
  const tFeat1Drift = progress(frame, 316, 524, EASE.inOut);

  // 3) Feature 2 dynamic 3D whip-orbit to opposite side (f=534..622) + calm hold drift (f=622..826)
  const tOrbitSwing = progress(frame, 534, 622, EASE.inOut);
  const tOrbitSettle = progress(frame, 622, 826, EASE.out);

  // 4) Feature 3 crisp front-alignment (f=834..900) + deliberate editorial zoom-in (f=894..1074)
  const tFrontAlign = progress(frame, 834, 900, EASE.inOut);
  const tFrontZoom = progress(frame, 894, 1074, EASE.out);

  // 5) Outro smooth exit downward (f=1074..1142)
  const tOutroExit = progress(frame, 1074, 1142, EASE.exit);

  // --- Continuous smartphone position ---
  let phoneX = lerp(0.42, 0.04, tIntroIn);
  phoneX = lerp(phoneX, 0.0, tFeat1Push);
  // Shift slightly right of center during left-badge Feature 2 so the left Safe-Zone chip balances cleanly
  phoneX = lerp(phoneX, 0.07, tOrbitSwing);
  phoneX = lerp(phoneX, 0.05, tOrbitSettle);
  phoneX = lerp(phoneX, 0.0, tFrontAlign);

  // Close-up Apple-style vertical anchoring: top bezel cleanly below header, core UI in middle Safe Zone
  let phoneY = lerp(-3.6, -0.52, tIntroIn);
  phoneY = lerp(phoneY, -0.56, tFeat1Push);
  phoneY = lerp(phoneY, -0.44, tOrbitSwing);
  phoneY = lerp(phoneY, -0.42, tOrbitSettle);
  phoneY = lerp(phoneY, -0.54, tFrontAlign);
  phoneY = lerp(phoneY, -0.58, tFrontZoom);
  phoneY = lerp(phoneY, -4.3, tOutroExit);

  const stagePresence =
    progress(frame, 155, 220, EASE.out) * (1 - progress(frame, 1074, 1114, EASE.out));
  phoneY += breath * stagePresence;

  const phoneZ = lerp(-0.4, 0.0, tIntroIn);

  // --- Continuous smartphone 3D rotation (radians) ---
  let rotY = lerp(-0.68, -0.22, tIntroIn);
  rotY = lerp(rotY, -0.1, tFeat1Push);
  rotY = lerp(rotY, -0.04, tFeat1Drift);
  // Bold opposite-side orbit (+0.42 rad peak -> confident +0.23 rad hero angle)
  rotY = lerp(rotY, 0.42, tOrbitSwing);
  rotY = lerp(rotY, 0.23, tOrbitSettle);
  // Dead-on steady front focus for Feature 3
  rotY = lerp(rotY, 0.0, tFrontAlign);

  let rotX = lerp(0.28, 0.055, tIntroIn);
  rotX = lerp(rotX, 0.02, tFeat1Push);
  rotX = lerp(rotX, 0.01, tFeat1Drift);
  rotX = lerp(rotX, 0.075, tOrbitSwing);
  rotX = lerp(rotX, 0.035, tOrbitSettle);
  rotX = lerp(rotX, 0.0, tFrontAlign);
  rotX = lerp(rotX, 0.28, tOutroExit);

  let rotZ = lerp(-0.14, -0.02, tIntroIn);
  rotZ = lerp(rotZ, -0.006, tFeat1Push);
  rotZ = lerp(rotZ, 0.0, tFeat1Drift);
  rotZ = lerp(rotZ, 0.038, tOrbitSwing);
  rotZ = lerp(rotZ, 0.016, tOrbitSettle);
  rotZ = lerp(rotZ, 0.0, tFrontAlign);

  // --- Continuous studio camera position (closer, punchier Reels framing!) ---
  let camX = lerp(0.32, 0.14, tIntroIn);
  camX = lerp(camX, 0.05, tFeat1Push);
  camX = lerp(camX, 0.01, tFeat1Drift);
  camX = lerp(camX, -0.52, tOrbitSwing);
  camX = lerp(camX, -0.28, tOrbitSettle);
  camX = lerp(camX, 0.0, tFrontAlign);

  let camY = lerp(0.2, 0.02, tIntroIn);
  camY = lerp(camY, 0.0, tFeat1Push);
  camY = lerp(camY, 0.04, tOrbitSwing);
  camY = lerp(camY, 0.0, tFrontAlign);
  camY = lerp(camY, -0.02, tFrontZoom);

  // Much closer camera Z so UI text is genuinely readable on Instagram mobile!
  let camZ = lerp(6.6, 5.25, tIntroIn);
  camZ = lerp(camZ, 4.92, tFeat1Push);
  camZ = lerp(camZ, 4.74, tFeat1Drift);
  // Slight pull-out arc during the big 3D orbit so the full angled silhouette breathes
  const orbitArcBack = Math.sin(tOrbitSwing * Math.PI) * 0.62;
  camZ = lerp(camZ, 5.42, tOrbitSwing) + orbitArcBack;
  camZ = lerp(camZ, 5.26, tOrbitSettle);
  camZ = lerp(camZ, 5.05, tFrontAlign);
  // Smooth front zoom-in focusing squarely on "6 Punkte" & "Programmzitat & Belege"
  camZ = lerp(camZ, 4.58, tFrontZoom);
  camZ = lerp(camZ, 5.8, tOutroExit);

  const lookY = lerp(0.05, 0.0, tFeat1Push);

  // --- Visibility & Screen crossfades ---
  const phoneVisibility =
    progress(frame, 110, 134, EASE.out) * (1 - progress(frame, 1108, 1142, EASE.exit));

  // Crisp screen crossfade right through peak orbit momentum
  const screenMix12 = progress(frame, 554, 578, EASE.inOut);
  const screenMix23 = progress(frame, 848, 872, EASE.inOut);

  // --- Subtle studio glass reflection sheen driven by 3D movement ---
  const introSheen = progress(frame, 125, 240, EASE.out);
  const orbitSheen = progress(frame, 534, 650, EASE.inOut);
  const frontSheen = progress(frame, 845, 990, EASE.out);
  const sheenPos = -0.2 + introSheen * 1.15 + orbitSheen * 1.05 + frontSheen * 0.7;
  const sheenIntensity =
    0.095 +
    Math.sin(tIntroIn * Math.PI) * 0.09 +
    Math.sin(tOrbitSwing * Math.PI) * 0.115 +
    Math.sin(tFrontAlign * Math.PI) * 0.075;

  // --- Soft contact shadow opacity ---
  const shadowOpacity =
    progress(frame, 148, 218, EASE.out) * (1 - progress(frame, 1076, 1120, EASE.exit));

  // --- Subtle authentic interactive focus highlights on the REAL screenshots ---
  // Feature 1: gentle tactile tap ripples on the two checked causes ("Ursachen per Antippen wählen")
  const tap1Progress = progress(frame, 316, 376, EASE.out);
  const tap2Progress = progress(frame, 374, 434, EASE.out);

  // Feature 2: soft editorial highlight sweep on "Blind-Duell" card once settled
  const duellFocusIn = progress(frame, 646, 684, EASE.out);
  const duellFocusOut = 1 - progress(frame, 795, 830, EASE.exit);
  const duellFocus = duellFocusIn * duellFocusOut;

  // Feature 3: calm highlight framing "6 Punkte & Programmzitat"
  const factsFocusIn = progress(frame, 912, 954, EASE.out);
  const factsFocusOut = 1 - progress(frame, 1042, 1074, EASE.exit);
  const factsFocus = factsFocusIn * factsFocusOut;

  return {
    camPos: [camX, camY, camZ],
    camLookAt: [0, lookY, 0],
    phonePos: [phoneX, phoneY, phoneZ],
    phoneRot: [rotX, rotY, rotZ],
    phoneVisibility,
    screenMix12,
    screenMix23,
    sheenPos,
    sheenIntensity,
    shadowOpacity,
    tap1Progress,
    tap2Progress,
    duellFocus,
    factsFocus,
  };
};
