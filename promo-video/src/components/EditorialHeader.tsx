import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { FONTS } from '../design/fonts';
import { EASE } from '../design/motion';
import { COLORS, SPRINGS } from '../design/tokens';

export type EditorialHeaderProps = {
  /** Step number indicator (1, 2, 3) */
  stepNumber: string;
  /** Small editorial kicker tag above the headline */
  kicker: string;
  /** Accent dot color for the kicker pill */
  accentColor?: string;
  /** Highlighted prefix (e.g. "1. ") */
  headlinePrefix: string;
  headlineRest: string;
  /** Supporting subline */
  subline: string;
  /** Duration of the enclosing scene in frames so exit runs cleanly */
  sceneDuration: number;
  /** Frame delay inside scene before entering */
  enterDelay?: number;
};

/**
 * Instagram-Reels-Safe-Zone calibrated editorial header:
 * - top: 126px (clears Reels top bar)
 * - left: 78px, right: 132px (clears Instagram right action rail!)
 * - Crisp spring entrance (from scale 0.965, never 0) & brisk symmetric exit
 */
export const EditorialHeader: React.FC<EditorialHeaderProps> = ({
  stepNumber,
  kicker,
  accentColor = COLORS.blue,
  headlinePrefix,
  headlineRest,
  subline,
  sceneDuration,
  enterDelay = 6,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Per choreograph Hard Rule #1: unified calm entrance (pill fades with lead, single gentle rise)
  const titleSpring = spring({
    frame: frame - enterDelay,
    fps,
    config: SPRINGS.editorial,
  });

  const subOpacity = interpolate(frame, [enterDelay + 6, enterDelay + 28], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.out,
  });

  // Calm exit 26 frames before handoff
  const exitStart = sceneDuration - 26;
  const exitProgress = interpolate(frame, [exitStart, sceneDuration - 4], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.exit,
  });

  const exitOpacity = 1 - exitProgress;
  const exitLift = -14 * exitProgress;

  const ruleScaleX = interpolate(frame, [enterDelay + 8, enterDelay + 42], [0.08, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.out,
  });

  return (
    <div
      style={{
        position: 'absolute',
        top: 124,
        left: 78,
        right: 134,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        opacity: exitOpacity,
        translate: `0px ${exitLift}px`,
        pointerEvents: 'none',
      }}
    >
      {/* Editorial Step Pill */}
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 11,
          padding: '8px 18px',
          borderRadius: 999,
          backgroundColor: COLORS.card,
          border: '2px solid rgba(26, 34, 51, 0.14)',
          boxShadow: '0 6px 18px rgba(26, 34, 51, 0.06)',
          marginBottom: 16,
          opacity: interpolate(titleSpring, [0, 0.7], [0, 1], { extrapolateRight: 'clamp' }),
        }}
      >
        <span
          style={{
            width: 11,
            height: 11,
            borderRadius: 999,
            backgroundColor: accentColor,
            display: 'inline-block',
          }}
        />
        <span
          style={{
            fontFamily: FONTS.body,
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: '0.045em',
            textTransform: 'uppercase',
            color: COLORS.inkMuted,
          }}
        >
          Schritt {stepNumber} · {kicker}
        </span>
      </div>

      {/* Main Editorial Headline */}
      <h2
        style={{
          margin: 0,
          fontFamily: FONTS.headline,
          fontSize: 58,
          fontWeight: 800,
          lineHeight: 1.06,
          letterSpacing: '-0.028em',
          color: COLORS.ink,
          opacity: interpolate(titleSpring, [0, 0.7], [0, 1], { extrapolateRight: 'clamp' }),
          translate: `0px ${(1 - titleSpring) * 14}px`,
        }}
      >
        <span style={{ color: COLORS.blue }}>{headlinePrefix}</span>
        {headlineRest}
      </h2>

      {/* Subtle Editorial Hairline Accent */}
      <div
        style={{
          marginTop: 15,
          marginBottom: 12,
          width: 64,
          height: 5,
          borderRadius: 999,
          backgroundColor: accentColor,
          transformOrigin: 'left center',
          scale: `${ruleScaleX} 1`,
          opacity: subOpacity,
        }}
      />

      {/* Supporting Subline */}
      <p
        style={{
          margin: 0,
          fontFamily: FONTS.body,
          fontSize: 34,
          fontWeight: 500,
          lineHeight: 1.24,
          letterSpacing: '-0.01em',
          color: COLORS.inkMuted,
          opacity: subOpacity,
          translate: `0px ${(1 - subOpacity) * 8}px`,
        }}
      >
        {subline}
      </p>
    </div>
  );
};
