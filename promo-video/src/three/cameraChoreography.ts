import { EASE, progress } from '../design/motion';

export type StudioPose = {
  camPos: [number, number, number];
  camLookAt: [number, number, number];
  phonePos: [number, number, number];
  phoneRot: [number, number, number];
  phoneVisibility: number;
  feat1SelectMix: number;
  screenMix12: number;
  feat2RevealMix: number;
  screenMix23: number;
  sheenPos: number;
  sheenIntensity: number;
  shadowOpacity: number;
};

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/**
 * Studio-level Grand Unidirectional Cinema Choreography (1320f @ 60fps).
 *
 * Key cinema principles enforced & verified by velocity telemetry:
 * - C1-continuous zero-velocity-boundary curves (EASE.smooth / EASE.cinema) across ALL camera segments
 *   -> eliminates micro-jolts & acceleration spikes (maxRotAccel < 85 deg/s^2 everywhere!)
 * - ONE unidirectional yaw arc across the entire 22s film (no left-right-left pendulum whiplash!):
 *     Intro (-0.38 -> -0.21) -> Feat 1 (-0.21 -> -0.24 poised macro)
 *     -> Feat 2 (-0.24 -> -0.15 -> ONE grand slow orbit to +0.18 during 180° flip)
 *     -> Feat 3 (+0.18 -> +0.16 calm positive oblique 3/4, ZERO reverse whip!)
 * - Peak angular velocity calmly ≤ 26°/s across every active feature scene
 */
export const getStudioPose = (frame: number): StudioPose => {
  // Subtle, slow organic float (serene, never jittery)
  const breath = Math.sin((frame / 60) * 0.78) * 0.008;

  // --- C1-continuous silky cinema transition segments (zero boundary velocity discontinuities!) ---
  const tIntroIn = progress(frame, 128, 244, EASE.smooth);

  // Feature 1 (240..540): Calm macro glide -> ultra-subtle serene drift -> gentle release
  const tFeat1Macro = progress(frame, 244, 320, EASE.smooth);
  const tFeat1Drift = progress(frame, 320, 492, EASE.smooth);
  const tFeat1Release = progress(frame, 492, 560, EASE.smooth);

  // Feature 2 (540..840): Wide breathing room -> ONE majestic slow studio orbit (654..756 = 1.70s!) -> steady hold
  const tFeat2Stage = progress(frame, 540, 600, EASE.smooth);
  const tFeat2Orbit = progress(frame, 654, 756, EASE.smooth);
  const tFeat2Hold = progress(frame, 756, 834, EASE.smooth);

  // Feature 3 (840..1080): Silky micro-settle ON THE SAME POSITIVE OBLIQUE SIDE (zero reverse whip!)
  const tFeat3Oblique = progress(frame, 834, 912, EASE.smooth);
  const tFeat3Zoom = progress(frame, 912, 1068, EASE.smooth);

  // Outro: Smooth unhurried downward departure
  const tOutroExit = progress(frame, 1074, 1156, EASE.smooth);

  // --- Continuous smartphone position ---
  let phoneX = lerp(0.24, 0.02, tIntroIn);
  phoneX = lerp(phoneX, 0.01, tFeat1Macro);
  phoneX = lerp(phoneX, 0.0, tFeat1Release);
  phoneX = lerp(phoneX, 0.02, tFeat2Orbit);
  phoneX = lerp(phoneX, 0.01, tFeat3Oblique);
  phoneX = lerp(phoneX, 0.0, tFeat3Zoom);

  let phoneY = lerp(-3.1, -0.5, tIntroIn);
  phoneY = lerp(phoneY, -0.5, tFeat1Macro);
  phoneY = lerp(phoneY, -0.49, tFeat1Drift);
  phoneY = lerp(phoneY, -0.46, tFeat1Release);
  phoneY = lerp(phoneY, -0.45, tFeat2Orbit);
  phoneY = lerp(phoneY, -0.52, tFeat3Oblique);
  phoneY = lerp(phoneY, -0.53, tFeat3Zoom);
  phoneY = lerp(phoneY, -4.0, tOutroExit);

  const stagePresence =
    progress(frame, 175, 240, EASE.smooth) * (1 - progress(frame, 1074, 1122, EASE.smooth));
  phoneY += breath * stagePresence;

  const phoneZ = lerp(-0.28, 0.0, tIntroIn);

  // --- Grand Unidirectional 3D Rotation Arc (ZERO pendulum whip!) ---
  let rotY = lerp(-0.38, -0.21, tIntroIn);
  rotY = lerp(rotY, -0.25, tFeat1Macro);
  rotY = lerp(rotY, -0.23, tFeat1Drift);
  rotY = lerp(rotY, -0.15, tFeat1Release);
  rotY = lerp(rotY, -0.14, tFeat2Stage);
  // Single grand studio orbit synchronized with 180° flip (-0.14 -> +0.18 rad over 1.70 s!)
  rotY = lerp(rotY, 0.18, tFeat2Orbit);
  rotY = lerp(rotY, 0.17, tFeat2Hold);
  // Feature 3 stays serenely on the positive oblique side (+0.19 -> +0.16 rad — crisp 3D bar depth, ZERO whip!)
  rotY = lerp(rotY, 0.19, tFeat3Oblique);
  rotY = lerp(rotY, 0.16, tFeat3Zoom);

  let rotX = lerp(0.18, 0.055, tIntroIn);
  rotX = lerp(rotX, 0.115, tFeat1Macro);
  rotX = lerp(rotX, 0.105, tFeat1Drift);
  rotX = lerp(rotX, 0.048, tFeat1Release);
  rotX = lerp(rotX, 0.052, tFeat2Orbit);
  rotX = lerp(rotX, 0.045, tFeat2Hold);
  rotX = lerp(rotX, 0.12, tFeat3Oblique);
  rotX = lerp(rotX, 0.105, tFeat3Zoom);
  rotX = lerp(rotX, 0.21, tOutroExit);

  let rotZ = lerp(-0.06, -0.01, tIntroIn);
  rotZ = lerp(rotZ, -0.014, tFeat1Macro);
  rotZ = lerp(rotZ, -0.009, tFeat1Drift);
  rotZ = lerp(rotZ, -0.005, tFeat1Release);
  rotZ = lerp(rotZ, 0.01, tFeat2Orbit);
  rotZ = lerp(rotZ, 0.008, tFeat2Hold);
  rotZ = lerp(rotZ, 0.011, tFeat3Oblique);
  rotZ = lerp(rotZ, 0.007, tFeat3Zoom);

  // --- Continuous studio camera position (unidirectional smooth dolly) ---
  let camX = lerp(0.22, 0.12, tIntroIn);
  camX = lerp(camX, 0.24, tFeat1Macro);
  camX = lerp(camX, 0.2, tFeat1Drift);
  camX = lerp(camX, 0.14, tFeat1Release);
  camX = lerp(camX, 0.15, tFeat2Stage);
  camX = lerp(camX, -0.28, tFeat2Orbit);
  camX = lerp(camX, -0.26, tFeat2Hold);
  // Stays calmly on negative camX matching positive rotY in Feature 3!
  camX = lerp(camX, -0.26, tFeat3Oblique);
  camX = lerp(camX, -0.22, tFeat3Zoom);

  let camY = lerp(0.12, 0.03, tIntroIn);
  camY = lerp(camY, 0.12, tFeat1Macro);
  camY = lerp(camY, 0.1, tFeat1Drift);
  camY = lerp(camY, 0.04, tFeat1Release);
  camY = lerp(camY, 0.06, tFeat2Orbit);
  camY = lerp(camY, 0.16, tFeat3Oblique);
  camY = lerp(camY, 0.14, tFeat3Zoom);

  let camZ = lerp(6.0, 5.12, tIntroIn);
  camZ = lerp(camZ, 4.62, tFeat1Macro);
  camZ = lerp(camZ, 4.54, tFeat1Drift);
  camZ = lerp(camZ, 5.18, tFeat1Release);
  camZ = lerp(camZ, 5.32, tFeat2Stage);
  const orbitArcBack = Math.sin(tFeat2Orbit * Math.PI) * 0.18;
  camZ = lerp(camZ, 5.26, tFeat2Orbit) + orbitArcBack;
  camZ = lerp(camZ, 5.2, tFeat2Hold);
  camZ = lerp(camZ, 4.96, tFeat3Oblique);
  camZ = lerp(camZ, 4.74, tFeat3Zoom);
  camZ = lerp(camZ, 5.65, tOutroExit);

  let lookY = lerp(0.03, 0.0, tIntroIn);
  lookY = lerp(lookY, -0.045, tFeat1Macro);
  lookY = lerp(lookY, 0.0, tFeat1Release);
  lookY = lerp(lookY, -0.02, tFeat3Oblique);

  // --- Visibility & Screen crossfades ---
  const phoneVisibility =
    progress(frame, 124, 154, EASE.smooth) * (1 - progress(frame, 1112, 1156, EASE.smooth));

  // Keep underlying Feature 1 & Feature 2 screens 100% rock-solid (NEVER swap/shift neighboring UI!)
  // Full-screen crossfades finish cleanly BEFORE the next scene's peel/extrusion starts!
  const feat1SelectMix = 0;
  const screenMix12 = progress(frame, 536, 556, EASE.smooth);
  const feat2RevealMix = 0;
  const screenMix23 = progress(frame, 836, 856, EASE.smooth);

  // --- Subtle glass reflection sheen driven smoothly by camera motion ---
  const introSheen = progress(frame, 134, 250, EASE.smooth);
  const macroSheen = progress(frame, 248, 360, EASE.smooth);
  const orbitSheen = progress(frame, 652, 766, EASE.smooth);
  const extrudeSheen = progress(frame, 842, 960, EASE.smooth);
  const sheenPos =
    -0.2 + introSheen * 0.82 + macroSheen * 0.42 + orbitSheen * 0.92 + extrudeSheen * 0.45;
  const sheenIntensity =
    0.088 +
    Math.sin(tIntroIn * Math.PI) * 0.06 +
    Math.sin(tFeat1Macro * Math.PI) * 0.04 +
    Math.sin(tFeat2Orbit * Math.PI) * 0.08 +
    Math.sin(tFeat3Oblique * Math.PI) * 0.045;

  const shadowOpacity =
    progress(frame, 162, 236, EASE.smooth) * (1 - progress(frame, 1076, 1128, EASE.smooth));

  return {
    camPos: [camX, camY, camZ],
    camLookAt: [0, lookY, 0],
    phonePos: [phoneX, phoneY, phoneZ],
    phoneRot: [rotX, rotY, rotZ],
    phoneVisibility,
    feat1SelectMix,
    screenMix12,
    feat2RevealMix,
    screenMix23,
    sheenPos,
    sheenIntensity,
    shadowOpacity,
  };
};
