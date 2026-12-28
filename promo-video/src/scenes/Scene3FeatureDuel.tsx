import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { BallotCross } from '../components/BallotCross';
import { EditorialHeader } from '../components/EditorialHeader';
import { FONTS } from '../design/fonts';
import { EASE } from '../design/motion';
import { SCENES } from '../design/timeline';
import { COLORS, SPRINGS } from '../design/tokens';

/**
 * Scene 3 (9–14 s | Frames 540–840) — Feature 2 (screen-2-duell.png)
 * Dynamic 3D orbit to the opposite side + Editorial Header +
 * subtle animated Kuli-Kreuz foreground chip positioned strictly inside
 * Instagram Reels Safe Zones (left side, well above bottom caption bar).
 */
export const Scene3FeatureDuel: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const duration = SCENES.feature2.durationInFrames;

  // Enters right after the 3D orbit swings into position
  const badgeSpring = spring({
    frame: frame - 64,
    fps,
    config: SPRINGS.tactile,
  });

  const exitProgress = interpolate(frame, [duration - 22, duration - 3], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.exit,
  });

  const badgeOpacity =
    interpolate(badgeSpring, [0, 0.6], [0, 1], { extrapolateRight: 'clamp' }) *
    (1 - exitProgress);
  const badgeX = (1 - badgeSpring) * -28 - exitProgress * 18;
  const badgeScale = (0.93 + badgeSpring * 0.07) * (1 - exitProgress * 0.03);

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

      {/* Instagram-Safe-Zone foreground animated Kuli-Kreuz chip (mid-left depth layer) */}
      <div
        style={{
          position: 'absolute',
          left: 64,
          bottom: 430, // Strictly clears Reels bottom caption & right action rail!
          display: 'flex',
          alignItems: 'center',
          gap: 18,
          padding: '18px 26px 18px 20px',
          borderRadius: 24,
          backgroundColor: 'rgba(255, 255, 255, 0.96)',
          border: `3px solid ${COLORS.ink}`,
          boxShadow:
            '0 18px 44px rgba(26, 34, 51, 0.16), 0 4px 12px rgba(26, 34, 51, 0.07)',
          opacity: badgeOpacity,
          translate: `${badgeX}px 0px`,
          scale: `${badgeScale}`,
          rotate: '-2deg',
          transformOrigin: 'left center',
        }}
      >
        <BallotCross
          frame={frame}
          startFrame={86}
          size={68}
          variant="circle"
          color={COLORS.kuliBlue}
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: 999,
                backgroundColor: COLORS.green,
                display: 'inline-block',
              }}
            />
            <span
              style={{
                fontFamily: FONTS.body,
                fontSize: 20,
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
              fontSize: 30,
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
