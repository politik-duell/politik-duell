import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { FONTS } from '../design/fonts';
import { EASE } from '../design/motion';
import { COLORS, SPRINGS } from '../design/tokens';

/**
 * Scene 5 (18–22 s | Frames 1080–1320) — High-Retention Outro & CTA
 * Positioned strictly inside Instagram Reels Safe Zones (bottom margin ≥ 320px)
 * so Logo, Claim, Stimmblau Badge ("politik-duell.de") and Privacy Note stay
 * 100% clear of Reels captions and right-side buttons, with tactile CTA pulse.
 */
export const Scene5OutroCta: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Collapsed from 7 competing steps into 2 serene, weighted editorial waves + 2.40s motionless CTA hold!
  const logoSpring = spring({
    frame: frame - 18,
    fps,
    config: SPRINGS.hero,
  });

  const claimSpring = spring({
    frame: frame - 26,
    fps,
    config: SPRINGS.editorial,
  });

  const ctaSpring = spring({
    frame: frame - 42,
    fps,
    config: SPRINGS.hero,
  });

  const privacyOpacity = interpolate(frame, [52, 76], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.out,
  });

  const dividerScaleX = interpolate(frame, [36, 72], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.out,
  });

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        paddingLeft: 84,
        paddingRight: 84,
        paddingTop: 130,
        paddingBottom: 320, // Keeps CTA badge + privacy note 100% above Reels caption bar!
        pointerEvents: 'none',
      }}
    >
      {/* Centered Real Logo inside crisp ballot-paper medallion */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          marginBottom: 46,
          opacity: interpolate(logoSpring, [0, 0.65], [0, 1], { extrapolateRight: 'clamp' }),
          translate: `0px ${(1 - logoSpring) * 30}px`,
          scale: `${0.93 + logoSpring * 0.07}`,
          transformOrigin: 'center bottom',
        }}
      >
        <div
          style={{
            width: 188,
            height: 188,
            borderRadius: 40,
            backgroundColor: COLORS.card,
            border: `3.5px solid ${COLORS.ink}`,
            boxShadow:
              '0 10px 0 rgba(26, 34, 51, 0.08), 0 24px 52px rgba(26, 34, 51, 0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 22,
          }}
        >
          <Img
            src={staticFile('assets/logo.svg')}
            style={{
              width: 126,
              height: 126,
              display: 'block',
            }}
          />
        </div>

        <span
          style={{
            fontFamily: FONTS.headline,
            fontSize: 38,
            fontWeight: 800,
            letterSpacing: '-0.025em',
            color: COLORS.ink,
          }}
        >
          Politik-Duell
        </span>
      </div>

      {/* Headline: "Entdecken. Vergleichen. Hinterfragen." — ONE unified calm entrance */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          marginBottom: 30,
          opacity: interpolate(claimSpring, [0, 0.7], [0, 1], { extrapolateRight: 'clamp' }),
          translate: `0px ${(1 - claimSpring) * 18}px`,
          scale: `${0.975 + claimSpring * 0.025}`,
          transformOrigin: 'center bottom',
        }}
      >
        <div
          style={{
            fontFamily: FONTS.headline,
            fontSize: 78,
            fontWeight: 800,
            lineHeight: 1.06,
            letterSpacing: '-0.03em',
            color: COLORS.ink,
          }}
        >
          Entdecken.
        </div>
        <div
          style={{
            fontFamily: FONTS.headline,
            fontSize: 78,
            fontWeight: 800,
            lineHeight: 1.06,
            letterSpacing: '-0.03em',
            color: COLORS.ink,
          }}
        >
          Vergleichen.
        </div>
        <div
          style={{
            fontFamily: FONTS.headline,
            fontSize: 78,
            fontWeight: 800,
            lineHeight: 1.06,
            letterSpacing: '-0.03em',
            color: COLORS.blue,
          }}
        >
          Hinterfragen.
        </div>
      </div>

      {/* Restrained editorial tri-accent divider */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          marginBottom: 30,
          scale: `${dividerScaleX} 1`,
          transformOrigin: 'center center',
        }}
      >
        <span style={{ width: 38, height: 4, borderRadius: 999, backgroundColor: COLORS.blue }} />
        <span style={{ width: 14, height: 4, borderRadius: 999, backgroundColor: COLORS.green }} />
        <span style={{ width: 14, height: 4, borderRadius: 999, backgroundColor: COLORS.yellow }} />
      </div>

      {/* Subline + CTA Badge arrive cleanly together as Wave 2, then hold motionless for 2.40s */}
      <p
        style={{
          margin: 0,
          marginBottom: 48,
          fontFamily: FONTS.body,
          fontSize: 38,
          fontWeight: 500,
          lineHeight: 1.3,
          textAlign: 'center',
          color: COLORS.inkMuted,
          maxWidth: 760,
          opacity: interpolate(ctaSpring, [0, 0.7], [0, 1], { extrapolateRight: 'clamp' }),
          translate: `0px ${(1 - ctaSpring) * 14}px`,
          transformOrigin: 'center top',
        }}
      >
        Jetzt kostenlos zu zweit im Browser spielen
      </p>

      {/* Primary Stimmblau CTA Badge — rock-steady authority, zero nervous twitch */}
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '26px 64px',
          borderRadius: 22,
          backgroundColor: COLORS.blue,
          border: `3.5px solid ${COLORS.ink}`,
          boxShadow: `0 11px 0 ${COLORS.kuliBlue}, 0 24px 48px rgba(31, 75, 184, 0.25)`,
          marginBottom: 38,
          opacity: interpolate(ctaSpring, [0, 0.65], [0, 1], { extrapolateRight: 'clamp' }),
          translate: `0px ${(1 - ctaSpring) * 18}px`,
          scale: `${0.965 + ctaSpring * 0.035}`,
          transformOrigin: 'center center',
        }}
      >
        <span
          style={{
            fontFamily: FONTS.headline,
            fontSize: 48,
            fontWeight: 800,
            letterSpacing: '-0.02em',
            color: COLORS.card,
          }}
        >
          politik-duell.de
        </span>
      </div>

      {/* Privacy micro-note underneath (quiet fade only per choreograph Decoration role) */}
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 14,
          padding: '12px 26px',
          borderRadius: 999,
          backgroundColor: 'rgba(255, 255, 255, 0.76)',
          border: '1.5px solid rgba(26, 34, 51, 0.12)',
          opacity: privacyOpacity,
        }}
      >
        <span
          style={{
            width: 10,
            height: 10,
            borderRadius: 999,
            backgroundColor: COLORS.green,
            display: 'inline-block',
            flexShrink: 0,
          }}
        />
        <span
          style={{
            fontFamily: FONTS.body,
            fontSize: 29,
            fontWeight: 600,
            color: COLORS.inkMuted,
            letterSpacing: '-0.005em',
          }}
        >
          Ohne Account · Ohne Cookies · Ohne Tracking
        </span>
      </div>
    </AbsoluteFill>
  );
};
