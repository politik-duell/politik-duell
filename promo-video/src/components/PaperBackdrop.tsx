import React from 'react';
import { AbsoluteFill } from 'remotion';
import { COLORS } from '../design/tokens';

/**
 * Editorial Studio Paper Backdrop (#eef1f5)
 * Bright daylight cyclorama gradient + subtle deterministic paper grain texture
 * (no dark mode, no harsh vignette, pure civic/print haptic feel).
 */
export const PaperBackdrop: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bg,
        backgroundImage: `
          radial-gradient(ellipse 92% 62% at 50% 18%, ${COLORS.bgLight} 0%, ${COLORS.bg} 58%, ${COLORS.bgShade} 100%),
          linear-gradient(180deg, rgba(255, 255, 255, 0.34) 0%, rgba(238, 241, 245, 0) 42%, rgba(26, 34, 51, 0.035) 100%)
        `,
        overflow: 'hidden',
      }}
    >
      {/* Subtle architectural paper grid rule lines at ultra-low editorial opacity */}
      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.032,
          pointerEvents: 'none',
        }}
      >
        <defs>
          <pattern id="editorial-paper-grid" width="72" height="72" patternUnits="userSpaceOnUse">
            <path
              d="M 72 0 L 0 0 0 72"
              fill="none"
              stroke={COLORS.ink}
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="1080" height="1920" fill="url(#editorial-paper-grid)" />
      </svg>

      {/* Deterministic subtle tactile paper fiber grain (static SVG turbulence) */}
      <svg
        width="1080"
        height="1920"
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.042,
          mixBlendMode: 'multiply',
          pointerEvents: 'none',
        }}
      >
        <filter id="paper-haptic-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves="3"
            seed="17"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#paper-haptic-grain)" />
      </svg>

      {/* Soft studio floor horizon band anchoring the 3D smartphone stage */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 460,
          background:
            'linear-gradient(180deg, rgba(227, 232, 240, 0) 0%, rgba(218, 225, 236, 0.42) 55%, rgba(210, 218, 231, 0.56) 100%)',
          pointerEvents: 'none',
        }}
      />
    </AbsoluteFill>
  );
};
