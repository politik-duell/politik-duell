import { Easing, interpolate } from 'remotion';

/**
 * Curated bezier easings from emil-design-eng:
 * Never use linear easing on UI or camera choreography.
 */
export const EASE = {
  /** Strong ease-out for crisp UI & card entrances */
  out: Easing.bezier(0.23, 1, 0.32, 1),
  /** Strong ease-in-out for 3D camera orbits & on-screen transitions */
  inOut: Easing.bezier(0.77, 0, 0.175, 1),
  /** Smooth Apple-like drawer / phone glide curve */
  glide: Easing.bezier(0.32, 0.72, 0, 1),
  /** Gentle exit curve (slightly snappier departure) */
  exit: Easing.bezier(0.4, 0, 0.2, 1),
  /** Organic pen-stroke curve: decisive start, controlled finish */
  pen: Easing.bezier(0.18, 0.88, 0.28, 1),
} as const;

export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

/**
 * Smoothly blends between keyframes using a non-linear bezier segment easing.
 */
export const smoothSegment = (
  frame: number,
  startFrame: number,
  endFrame: number,
  from: number,
  to: number,
  easing: (t: number) => number = EASE.inOut,
): number => {
  return interpolate(frame, [startFrame, endFrame], [from, to], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing,
  });
};

/**
 * Smooth cubic Hermite progress in [0, 1] for continuous chained camera transitions.
 */
export const progress = (
  frame: number,
  startFrame: number,
  endFrame: number,
  easing: (t: number) => number = EASE.inOut,
): number => {
  return interpolate(frame, [startFrame, endFrame], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing,
  });
};
