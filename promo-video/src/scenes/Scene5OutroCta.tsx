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

  const logoSpring = spring({
    frame: frame - 14,
    fps,
    config: SPRINGS.hero,
  });

  const line1Spring = spring({
    frame: frame - 24,
    fps,
    config: SPRINGS.editorial,
  });

  const line2Spring = spring({
    frame: frame - 31,
    fps,
    config: SPRINGS.editorial,
  });

  const line3Spring = spring({
    frame: frame - 38,
    fps,
    config: SPRINGS.editorial,
  });

  const sublineSpring = spring({
    frame: frame - 48,
    fps,
    config: SPRINGS.editorial,
  });

  const badgeSpring = spring({
    frame: frame - 58,
    fps,
    config: SPRINGS.tactile,
  });

  const privacySpring = spring({
    frame: frame - 70,
    fps,
    config: SPRINGS.editorial,
  });

  // Subtle tactile button-press invitation pulse (160ms down/up per emil-design-eng)
  const tapPulse = interpolate(frame, [104, 109, 117], [1, 0.968, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.out,
  });

  const dividerScaleX = interpolate(frame, [40, 76], [0, 1], {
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

      {/* Headline: "Entdecken. Vergleichen. Hinterfragen." */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          marginBottom: 30,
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
            opacity: interpolate(line1Spring, [0, 0.7], [0, 1], { extrapolateRight: 'clamp' }),
            translate: `0px ${(1 - line1Spring) * 24}px`,
            scale: `${0.96 + line1Spring * 0.04}`,
            transformOrigin: 'center bottom',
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
            opacity: interpolate(line2Spring, [0, 0.7], [0, 1], { extrapolateRight: 'clamp' }),
            translate: `0px ${(1 - line2Spring) * 24}px`,
            scale: `${0.96 + line2Spring * 0.04}`,
            transformOrigin: 'center bottom',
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
            opacity: interpolate(line3Spring, [0, 0.7], [0, 1], { extrapolateRight: 'clamp' }),
            translate: `0px ${(1 - line3Spring) * 24}px`,
            scale: `${0.96 + line3Spring * 0.04}`,
            transformOrigin: 'center bottom',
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

      {/* Subline */}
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
          opacity: interpolate(sublineSpring, [0, 0.75], [0, 1], { extrapolateRight: 'clamp' }),
          translate: `0px ${(1 - sublineSpring) * 16}px`,
          transformOrigin: 'center top',
        }}
      >
        Jetzt kostenlos zu zweit im Browser spielen
      </p>

      {/* Primary Stimmblau CTA Badge with subtle tactile press pulse */}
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
          opacity: interpolate(badgeSpring, [0, 0.65], [0, 1], { extrapolateRight: 'clamp' }),
          translate: `0px ${(1 - badgeSpring) * 22}px`,
          scale: `${(0.94 + badgeSpring * 0.06) * tapPulse}`,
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

      {/* Privacy micro-note underneath */}
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 14,
          padding: '12px 26px',
          borderRadius: 999,
          backgroundColor: 'rgba(255, 255, 255, 0.76)',
          border: '1.5px solid rgba(26, 34, 51, 0.12)',
          opacity: interpolate(privacySpring, [0, 0.8], [0, 1], { extrapolateRight: 'clamp' }),
          translate: `0px ${(1 - privacySpring) * 14}px`,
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
