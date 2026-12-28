/**
 * Master timeline & 120 BPM editorial beat grid (60 FPS).
 * 1 beat = 0.5 s = 30 frames | 1 bar = 2.0 s = 120 frames.
 * Total duration: 22 s = 44 beats = 1320 frames.
 */
export const VIDEO_FPS = 60;
export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;
export const VIDEO_DURATION_SECONDS = 22;
export const VIDEO_DURATION_FRAMES = VIDEO_DURATION_SECONDS * VIDEO_FPS; // 1320

export const BPM = 120;
export const FRAMES_PER_BEAT = (60 / BPM) * VIDEO_FPS; // 30 frames

/** Convert beat index (supports fractional beats) to exact frame number */
export const beatF = (beat: number): number => Math.round(beat * FRAMES_PER_BEAT);

export const SCENES = {
  /** 0–4 s | Intro-Hook: Stimmzettel-Karte, Kuli-Kreuz, 3D-Phone schwenkt ein */
  intro: {
    id: '01-intro-hook',
    label: '01 Intro-Hook',
    from: beatF(0), // 0
    durationInFrames: beatF(8), // 240 (4s)
  },
  /** 4–9 s | Feature 1: Alltagsproblem eingeben (screen-1-problem.png) */
  feature1: {
    id: '02-feature-problem',
    label: '02 Feature 1: Alltagsproblem',
    from: beatF(8), // 240
    durationInFrames: beatF(10), // 300 (5s)
  },
  /** 9–14 s | Feature 2: Direkt- oder Blind-Duell (screen-2-duell.png) + 3D Orbit */
  feature2: {
    id: '03-feature-duell',
    label: '03 Feature 2: Direkt-/Blind-Duell',
    from: beatF(18), // 540
    durationInFrames: beatF(10), // 300 (5s)
  },
  /** 14–18 s | Feature 3: Fakten statt Bauchgefühl (screen-3-aufloesung.png) */
  feature3: {
    id: '04-feature-fakten',
    label: '04 Feature 3: Fakten & Belege',
    from: beatF(28), // 840
    durationInFrames: beatF(8), // 240 (4s)
  },
  /** 18–22 s | Outro & CTA: Phone gleitet raus, Logo + Claim + Badge */
  outro: {
    id: '05-outro-cta',
    label: '05 Outro & CTA',
    from: beatF(36), // 1080
    durationInFrames: beatF(8), // 240 (4s)
  },
} as const;
