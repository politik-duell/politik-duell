import { Easing, interpolate } from 'remotion';

/**
 * Curated studio-grade cinema & editorial bezier curves:
 * - Zero linear motion
 * - Controlled peak velocity (no harsh whip-pan spikes on 3D cameras or flips)
 * - Decisive weighted deceleration that settles cleanly into calm reading holds
 */
export const EASE = {
  /** Calm, authoritative ease-out for typography & ballot card entrances */
  out: Easing.bezier(0.22, 1, 0.36, 1),
  /** Pure C1 zero-start/zero-end-velocity sinusoidal S-curve (zero micro-jolts on chained camera drift!) */
  smooth: Easing.bezier(0.37, 0, 0.63, 1),
  /** Silky cinema S-curve for 3D camera moves & 180° flips (low peak velocity, zero whiplash!) */
  cinema: Easing.bezier(0.42, 0.0, 0.22, 1.0),
  /** Balanced smooth S-curve for gentle on-screen glides & retracts */
  inOut: Easing.bezier(0.45, 0.04, 0.28, 1.0),
  /** Silky weighted glide for smartphone hero entry & peel-out release */
  glide: Easing.bezier(0.25, 0.85, 0.25, 1.0),
  /** Clean unhurried exit curve */
  exit: Easing.bezier(0.36, 0, 0.24, 1),
  /** Organic ballpoint pen-stroke curve: deliberate start, calm finish */
  pen: Easing.bezier(0.22, 0.86, 0.32, 1),
} as const;

export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

export const smoothSegment = (
  frame: number,
  startFrame: number,
  endFrame: number,
  from: number,
  to: number,
  easing: (t: number) => number = EASE.cinema,
): number => {
  return interpolate(frame, [startFrame, endFrame], [from, to], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing,
  });
};

export const progress = (
  frame: number,
  startFrame: number,
  endFrame: number,
  easing: (t: number) => number = EASE.cinema,
): number => {
  return interpolate(frame, [startFrame, endFrame], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing,
  });
};
