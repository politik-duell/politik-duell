import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { BallotCross } from '../components/BallotCross';
import { FONTS } from '../design/fonts';
import { EASE } from '../design/motion';
import { COLORS, SPRINGS } from '../design/tokens';

/**
 * Scene 1 (0–4 s | Frames 0–240) — High-Impact Thumb-Stop Intro-Hook
 * Monumental minimalist Stimmzettel-Karte with immediate Kuli-Kreuz (#1238a6)
 * drawn inside the first second (0.27–0.98 s) right beside "Wer hat die wirksamere Lösung?".
 * Hands off directly — with zero filler text — into the 3D Smartphone sweeping into close-up.
 */
export const Scene1IntroHook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Calm, weighted ballot-card entrance (zero bounce!)
  const cardSpring = spring({
    frame,
    fps,
    config: SPRINGS.editorial,
  });

  // Crisp highlight sweep behind "wirksamere" right as the pen finishes stroke 2
  const highlightScaleX = interpolate(frame, [48, 82], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.out,
  });

  // Generous 1.03s calm reading hold (f=68..130), then unhurried upward handoff as phone glides in
  const exitProgress = interpolate(frame, [130, 174], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.cinema,
  });

  // Instant thumb-stop poster frame at f=0 (already crisp & legible, zero blank first frame!)
  const cardOpacity =
    interpolate(frame, [0, 8], [0.96, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }) *
    (1 - exitProgress);

  const cardY = (1 - cardSpring) * 14 - exitProgress * 140;
  const cardRotate = (1 - cardSpring) * -0.8 - exitProgress * 1.4;
  const cardScale = (0.982 + cardSpring * 0.018) * (1 - exitProgress * 0.035);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {/* Monumental Stimmzettel-Karte inside Instagram Reels center Safe Zone */}
      {exitProgress < 0.999 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            paddingLeft: 66,
            paddingRight: 66,
            paddingBottom: 150, // Keeps card strictly above Reels caption zone
          }}
        >
          <div
            style={{
              width: '100%',
              backgroundColor: COLORS.card,
              borderRadius: 32,
              border: `4px solid ${COLORS.ink}`,
              boxShadow:
                '0 12px 0 rgba(26, 34, 51, 0.09), 0 32px 72px rgba(26, 34, 51, 0.14)',
              padding: '44px 48px 58px',
              opacity: cardOpacity,
              translate: `0px ${cardY}px`,
              rotate: `${cardRotate}deg`,
              scale: `${cardScale}`,
              transformOrigin: 'center bottom',
            }}
          >
            {/* Editorial Ballot Header Strip */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: 26,
                marginBottom: 42,
                borderBottom: `3px solid ${COLORS.ink}`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <span
                  style={{
                    width: 15,
                    height: 15,
                    borderRadius: 999,
                    backgroundColor: COLORS.blue,
                    display: 'inline-block',
                  }}
                />
                <span
                  style={{
                    fontFamily: FONTS.body,
                    fontSize: 25,
                    fontWeight: 700,
                    letterSpacing: '0.09em',
                    textTransform: 'uppercase',
                    color: COLORS.ink,
                  }}
                >
                  Stimmzettel · Politik-Duell
                </span>
              </div>

              {/* Restrained editorial tri-dot mark (Stimmblau, Grün, Gelb) */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  style={{
                    width: 11,
                    height: 11,
                    borderRadius: 999,
                    backgroundColor: COLORS.blue,
                  }}
                />
                <span
                  style={{
                    width: 11,
                    height: 11,
                    borderRadius: 999,
                    backgroundColor: COLORS.green,
                  }}
                />
                <span
                  style={{
                    width: 11,
                    height: 11,
                    borderRadius: 999,
                    backgroundColor: COLORS.yellow,
                  }}
                />
              </div>
            </div>

            {/* Primary Ballot Row: Instant animated Kuli-Kreuz + bold Hook Headline */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 40,
              }}
            >
              <div style={{ flexShrink: 0 }}>
                <BallotCross
                  frame={frame}
                  startFrame={10}
                  size={140}
                  variant="circle"
                  color={COLORS.kuliBlue}
                />
              </div>

              <div style={{ flex: 1 }}>
                <h1
                  style={{
                    margin: 0,
                    fontFamily: FONTS.headline,
                    fontSize: 70,
                    fontWeight: 800,
                    lineHeight: 1.06,
                    letterSpacing: '-0.03em',
                    color: COLORS.ink,
                  }}
                >
                  Wer hat die{' '}
                  <span style={{ position: 'relative', display: 'inline-block' }}>
                    <span
                      style={{
                        position: 'absolute',
                        left: -8,
                        right: -8,
                        bottom: 4,
                        height: 24,
                        borderRadius: 7,
                        backgroundColor: COLORS.blueLight,
                        transformOrigin: 'left center',
                        scale: `${highlightScaleX} 1`,
                        zIndex: 0,
                      }}
                    />
                    <span style={{ position: 'relative', zIndex: 1, color: COLORS.blue }}>
                      wirksamere
                    </span>
                  </span>{' '}
                  Lösung?
                </h1>
              </div>
            </div>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
