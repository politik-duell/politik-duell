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
 * Calibrated spring presets following emil-design-eng & editorial restraint:
 * confident deceleration, zero cartoon jitter, responsive settle.
 */
export const SPRINGS = {
  /** Calm, authoritative entrance for headlines and ballot cards */
  editorial: {
    damping: 26,
    stiffness: 170,
    mass: 0.95,
  },
  /** Crisp, tactile pop for badges, pills and foreground accents */
  tactile: {
    damping: 22,
    stiffness: 220,
    mass: 0.85,
  },
  /** Smooth weighted settle for hero logo & CTA lockup */
  hero: {
    damping: 28,
    stiffness: 150,
    mass: 1.05,
  },
  /** Gentle, unhurried settle for 3D camera / floating UI elements */
  float: {
    damping: 32,
    stiffness: 120,
    mass: 1.1,
  },
} as const;
