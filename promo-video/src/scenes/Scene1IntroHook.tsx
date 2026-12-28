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

  // Snappy weighted ballot-card entrance (starts immediately on frame 0!)
  const cardSpring = spring({
    frame,
    fps,
    config: SPRINGS.tactile,
  });

  const textSpring = spring({
    frame: frame - 6,
    fps,
    config: SPRINGS.editorial,
  });

  // Crisp highlight sweep behind "wirksamere" right as the pen finishes stroke 2
  const highlightScaleX = interpolate(frame, [44, 72], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.out,
  });

  // Confident upward handoff exit (f=112..152) as the 3D smartphone sweeps up from below
  const exitProgress = interpolate(frame, [112, 152], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.glide,
  });

  const cardOpacity =
    interpolate(cardSpring, [0, 0.45], [0, 1], { extrapolateRight: 'clamp' }) *
    (1 - exitProgress);

  const cardY = (1 - cardSpring) * 44 - exitProgress * 190;
  const cardRotate = (1 - cardSpring) * -2.6 - exitProgress * 2.2;
  const cardScale = (0.94 + cardSpring * 0.06) * (1 - exitProgress * 0.045);

  // Subtle quiet brand pill at top only while the 3D phone finishes sweeping in (f=145..238)
  const phoneCueOpacity = interpolate(frame, [142, 168, 214, 236], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.out,
  });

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
                  startFrame={16}
                  size={140}
                  variant="circle"
                  color={COLORS.kuliBlue}
                />
              </div>

              <div
                style={{
                  flex: 1,
                  opacity: interpolate(textSpring, [0, 0.7], [0, 1], {
                    extrapolateRight: 'clamp',
                  }),
                  translate: `0px ${(1 - textSpring) * 18}px`,
                  transformOrigin: 'left bottom',
                }}
              >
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

      {/* Minimalist subtle brand pill while 3D smartphone glides in (zero filler clutter) */}
      {phoneCueOpacity > 0.001 && (
        <div
          style={{
            position: 'absolute',
            top: 146,
            left: 78,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 22px',
            borderRadius: 999,
            backgroundColor: COLORS.card,
            border: `2px solid ${COLORS.ink}`,
            boxShadow: '0 8px 24px rgba(26, 34, 51, 0.08)',
            opacity: phoneCueOpacity,
          }}
        >
          <span
            style={{
              width: 11,
              height: 11,
              borderRadius: 999,
              backgroundColor: COLORS.blue,
              display: 'inline-block',
            }}
          />
          <span
            style={{
              fontFamily: FONTS.headline,
              fontSize: 28,
              fontWeight: 800,
              letterSpacing: '-0.02em',
              color: COLORS.ink,
            }}
          >
            Politik-Duell
          </span>
        </div>
      )}
    </AbsoluteFill>
  );
};
