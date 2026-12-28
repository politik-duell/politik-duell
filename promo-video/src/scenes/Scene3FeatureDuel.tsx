import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { BallotCross } from '../components/BallotCross';
import { EditorialHeader } from '../components/EditorialHeader';
import { FONTS } from '../design/fonts';
import { EASE } from '../design/motion';
import { SCENES } from '../design/timeline';
import { COLORS } from '../design/tokens';

/**
 * Scene 3 (9–14 s | Frames 540–840) — Feature 2 (screen-2-blind-duell.png)
 * Dynamic 3D orbit & synchronized 180° card flip + quiet Kuli-Kreuz decoration fade-in.
 */
export const Scene3FeatureDuel: React.FC = () => {
  const frame = useCurrentFrame();
  const duration = SCENES.feature2.durationInFrames;

  // Enters smoothly right as the blind cards peel open (f=40..66 = global f=580..606, during blind phase!)
  const badgeIn = interpolate(frame, [40, 66], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.smooth,
  });

  const exitProgress = interpolate(frame, [duration - 26, duration - 4], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.exit,
  });

  const badgeOpacity = badgeIn * (1 - exitProgress);
  const badgeY = (1 - badgeIn) * 8 + exitProgress * 8;
  const badgeScale = 0.985 + badgeIn * 0.015;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <EditorialHeader
        stepNumber="2"
        kicker="Spielmodus"
        accentColor={COLORS.green}
        headlinePrefix="2. "
        headlineRest="Direkt- oder Blind-Duell"
        subline="Erst anonym lesen. Dann auflösen."
        sceneDuration={duration}
        enterDelay={8}
      />

      {/* Compact Instagram-Safe-Zone Kuli-Kreuz stamp (bottom >= 325px matching Outro, 100% opaque white card!) */}
      <div
        style={{
          position: 'absolute',
          left: 68,
          bottom: 325,
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          padding: '11px 20px 11px 15px',
          borderRadius: 20,
          backgroundColor: COLORS.card,
          border: `3px solid ${COLORS.ink}`,
          boxShadow:
            '0 18px 40px rgba(26, 34, 51, 0.14), 0 4px 10px rgba(26, 34, 51, 0.06)',
          opacity: badgeOpacity,
          translate: `0px ${badgeY}px`,
          scale: `${badgeScale}`,
          rotate: '-1.0deg',
          transformOrigin: 'left bottom',
        }}
      >
        <BallotCross
          frame={frame}
          startFrame={50}
          size={46}
          variant="circle"
          color={COLORS.kuliBlue}
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: 999,
                backgroundColor: COLORS.green,
                display: 'inline-block',
              }}
            />
            <span
              style={{
                fontFamily: FONTS.body,
                fontSize: 18,
                fontWeight: 700,
                letterSpacing: '0.055em',
                textTransform: 'uppercase',
                color: COLORS.green,
              }}
            >
              Blind-Modus
            </span>
          </div>
          <span
            style={{
              fontFamily: FONTS.headline,
              fontSize: 26,
              fontWeight: 800,
              letterSpacing: '-0.022em',
              color: COLORS.ink,
              lineHeight: 1.12,
            }}
          >
            Erst Inhalt, dann Partei
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
