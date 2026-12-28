export const COLORS = {
  /** Paper grey-blue studio background */
  bg: '#eef1f5',
  bgLight: '#f6f8fb',
  bgShade: '#e3e8f0',
  /** Crisp ballot card white */
  card: '#ffffff',
  /** Primary editorial ink & contours */
  ink: '#1a2233',
  inkMuted: '#424e63',
  inkSubtle: '#5c687d',
  /** Brand primary accent: Stimmblau */
  blue: '#1f4bb8',
  /** Hand-drawn ballpoint cross: Kuli-Kreuz */
  kuliBlue: '#1238a6',
  /** Soft ballot highlight tint */
  blueLight: '#e4ebfb',
  /** Secondary editorial accents */
  green: '#2f9e7a',
  greenSoft: '#e4f5ef',
  yellow: '#f2b441',
  yellowSoft: '#fdf3dc',
  /** Subtle structural dividers */
  border: 'rgba(26, 34, 51, 0.14)',
  borderStrong: '#1a2233',
  /** Hardware chassis harmonized with ink */
  chassis: '#232c3d',
  chassisHighlight: '#3b475e',
  chassisBezel: '#0f141f',
} as const;

export const LAYOUT = {
  width: 1080,
  height: 1920,
  safeX: 84,
  safeTop: 112,
  safeBottom: 116,
} as const;

/**
 * Critically damped studio-grade spring presets (heavy ballot cardstock physics):
 * weighted mass, zero nervous bounce or plastic jitter, serene settle.
 */
export const SPRINGS = {
  /** Calm, authoritative entrance for headlines and ballot cards (zero overshoot) */
  editorial: {
    damping: 34,
    stiffness: 130,
    mass: 1.05,
  },
  /** Weighted tactile cardstock lift & press return (solid, unhurried) */
  tactile: {
    damping: 30,
    stiffness: 150,
    mass: 1.05,
  },
  /** Smooth weighted settle for hero logo & CTA lockup */
  hero: {
    damping: 36,
    stiffness: 115,
    mass: 1.15,
  },
  /** Architectural zero-bounce extrusion & floating 3D elements */
  float: {
    damping: 36,
    stiffness: 110,
    mass: 1.2,
  },
} as const;
