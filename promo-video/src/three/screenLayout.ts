import { PHONE_METRICS } from './cardGeometry';

/**
 * Normalized top-origin UV box [u0..u1 from left, v0..v1 from top]
 * measured pixel-accurately from the real 1290x2796 Politik-Duell screenshots.
 */
export type ScreenRect = {
  u0: number;
  u1: number;
  v0: number;
  v1: number;
};

export const SCREEN_ASSETS = {
  feat1Offen: 'assets/screen-1-ursachen-offen.png',
  feat1Gewaehlt: 'assets/screen-1-ursachen-gewaehlt.png',
  feat2Blind: 'assets/screen-2-blind-duell.png',
  feat2Aufgeloest: 'assets/screen-2-blind-aufgeloest.png',
  feat3Aufloesung: 'assets/screen-3-aufloesung-belege.png',
} as const;

export const SCREEN_RECTS = {
  /** Feature 1 (screen-1-ursachen-offen.png): exact pixel rects of unselected Chip 0 & Chip 3 */
  feat1Chip1Offen: { u0: 0.0721, u1: 0.9271, v0: 0.554, v1: 0.5969 } satisfies ScreenRect,
  feat1Chip2Offen: { u0: 0.0721, u1: 0.9271, v0: 0.7825, v1: 0.8512 } satisfies ScreenRect,

  /** Feature 2 (screen-2-blind-duell.png): exact outer-border rects of Weg A & Weg B (zero corner peek on landing!) */
  feat2WegAFront: { u0: 0.0695, u1: 0.9288, v0: 0.1462, v1: 0.3412 } satisfies ScreenRect,
  feat2WegBFront: { u0: 0.0695, u1: 0.9288, v0: 0.3532, v1: 0.5236 } satisfies ScreenRect,

  /** Feature 2 (screen-2-blind-aufgeloest.png): tightly framed revealed Weg A & Weg B blocks for crisp readability! */
  feat2WegABack: { u0: 0.068, u1: 0.905, v0: 0.144, v1: 0.372 } satisfies ScreenRect,
  feat2WegBBack: { u0: 0.068, u1: 0.916, v0: 0.534, v1: 0.696 } satisfies ScreenRect,

  /** Feature 3 (screen-3-aufloesung-belege.png): exact pixel rects of both score bar halves + open quote block */
  feat3BarLeft: { u0: 0.277, u1: 0.4977, v0: 0.134, v1: 0.1619 } satisfies ScreenRect,
  feat3BarRight: { u0: 0.5023, u1: 0.743, v0: 0.134, v1: 0.1619 } satisfies ScreenRect,
  /** u0 = 0.086 stays strictly right of the green vertical rule (u=0.0806) with 31px clean white left margin! */
  feat3QuoteCard: { u0: 0.086, u1: 0.932, v0: 0.372, v1: 0.658 } satisfies ScreenRect,
} as const;

/** Convert a normalized top-origin ScreenRect into exact phone-local center X, Y and width/height */
export const rectToPhoneSpace = (r: ScreenRect) => {
  const cx = ((r.u0 + r.u1) / 2 - 0.5) * PHONE_METRICS.screenW;
  const cy = (0.5 - (r.v0 + r.v1) / 2) * PHONE_METRICS.screenH;
  const w = (r.u1 - r.u0) * PHONE_METRICS.screenW;
  const h = (r.v1 - r.v0) * PHONE_METRICS.screenH;
  return { cx, cy, w, h };
};

/** Convert top-origin ScreenRect into WebGL bottom-origin UV bounds [uMin, uMax, vMin, vMax] */
export const rectToWebGLUv = (r: ScreenRect): [number, number, number, number] => [
  r.u0,
  r.u1,
  1 - r.v1,
  1 - r.v0,
];
