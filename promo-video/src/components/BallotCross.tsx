import React from 'react';
import { evolvePath } from '@remotion/paths';
import { interpolate } from 'remotion';
import { EASE } from '../design/motion';
import { COLORS } from '../design/tokens';

/**
 * Hand-drawn-style ballpoint pen cross (Kuli-Kreuz in #1238a6) derived from
 * Politik-Duell's real logo stroke geometry. Draws in two natural sequential strokes
 * with a brief pen-lift pause between diagonal 1 and diagonal 2.
 */
const STROKE_1 = 'M 15.5 16.2 C 24.8 24.6, 37.4 37.8, 48.2 47.4';
const STROKE_2 = 'M 47.8 14.8 C 38.6 25.0, 26.2 38.4, 15.8 49.4';

export type BallotCrossProps = {
  /** Local frame relative to when the cross should start drawing */
  frame: number;
  /** Frame when stroke 1 starts */
  startFrame?: number;
  /** Size in px */
  size?: number;
  /** Optional circular ballot ring around the cross (like German Stimmzettel) */
  variant?: 'circle' | 'box' | 'plain';
  /** Stroke color (defaults to brand Kuli-Kreuz #1238a6) */
  color?: string;
};

export const BallotCross: React.FC<BallotCrossProps> = ({
  frame,
  startFrame = 0,
  size = 112,
  variant = 'circle',
  color = COLORS.kuliBlue,
}) => {
  // Stroke 1: decisive 18-frame stroke (300ms @ 60fps)
  const p1 = interpolate(frame, [startFrame, startFrame + 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.pen,
  });

  // Brief 5-frame pen-lift pause (83ms), then Stroke 2: 20 frames (333ms)
  const p2 = interpolate(frame, [startFrame + 23, startFrame + 43], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.pen,
  });

  // Subtle paper-ink pressure settle right as cross finishes
  const settleScale = interpolate(
    frame,
    [startFrame + 36, startFrame + 44, startFrame + 56],
    [1, 1.035, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: EASE.out,
    },
  );

  // Subtle light-blue highlight fill inside ballot circle once crossed
  const fillOpacity = interpolate(frame, [startFrame + 14, startFrame + 44], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.out,
  });

  const evo1 = evolvePath(p1, STROKE_1);
  const evo2 = evolvePath(p2, STROKE_2);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      style={{
        display: 'block',
        overflow: 'visible',
        scale: `${settleScale}`,
        transformOrigin: 'center center',
      }}
    >
      {variant === 'circle' && (
        <>
          <circle
            cx="32"
            cy="32"
            r="27"
            fill={COLORS.blueLight}
            opacity={fillOpacity * 0.72}
          />
          <circle
            cx="32"
            cy="32"
            r="27"
            fill="none"
            stroke={COLORS.ink}
            strokeWidth="2.8"
          />
        </>
      )}

      {variant === 'box' && (
        <>
          <rect
            x="5"
            y="5"
            width="54"
            height="54"
            rx="11"
            fill={COLORS.blueLight}
            opacity={fillOpacity * 0.78}
          />
          <rect
            x="5"
            y="5"
            width="54"
            height="54"
            rx="11"
            fill="none"
            stroke={COLORS.ink}
            strokeWidth="2.8"
          />
        </>
      )}

      {/* Stroke 1: soft outer ink halo + crisp ballpoint core */}
      {p1 > 0.005 && (
        <>
          <path
            d={STROKE_1}
            fill="none"
            stroke={color}
            strokeOpacity={0.22}
            strokeWidth="7.4"
            strokeLinecap="round"
            strokeDasharray={evo1.strokeDasharray}
            strokeDashoffset={evo1.strokeDashoffset}
          />
          <path
            d={STROKE_1}
            fill="none"
            stroke={color}
            strokeWidth="5.2"
            strokeLinecap="round"
            strokeDasharray={evo1.strokeDasharray}
            strokeDashoffset={evo1.strokeDashoffset}
          />
        </>
      )}

      {/* Stroke 2: organic crossing pen stroke */}
      {p2 > 0.005 && (
        <>
          <path
            d={STROKE_2}
            fill="none"
            stroke={color}
            strokeOpacity={0.22}
            strokeWidth="7.4"
            strokeLinecap="round"
            strokeDasharray={evo2.strokeDasharray}
            strokeDashoffset={evo2.strokeDashoffset}
          />
          <path
            d={STROKE_2}
            fill="none"
            stroke={color}
            strokeWidth="5.2"
            strokeLinecap="round"
            strokeDasharray={evo2.strokeDasharray}
            strokeDashoffset={evo2.strokeDashoffset}
          />
        </>
      )}
    </svg>
  );
};
