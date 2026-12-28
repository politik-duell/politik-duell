import React from 'react';
import { AbsoluteFill, Sequence, Track, useVideoConfig } from 'remotion';
import { SfxPlaceholderTrack } from './audio/SfxPlaceholderTrack';
import { PaperBackdrop } from './components/PaperBackdrop';
import { Scene1IntroHook } from './scenes/Scene1IntroHook';
import { Scene2FeatureProblem } from './scenes/Scene2FeatureProblem';
import { Scene3FeatureDuel } from './scenes/Scene3FeatureDuel';
import { Scene4FeatureFacts } from './scenes/Scene4FeatureFacts';
import { Scene5OutroCta } from './scenes/Scene5OutroCta';
import { Studio3DStage } from './three/Studio3DStage';

export type PolitikDuellPromoProps = {
  /** Aktiviert die gemasterten CC0-Foley-SFX aus `public/audio/sfx/`. */
  readonly enableSfxAudio: boolean;
  /** Aktiviert das Editorial-Musikbett (`public/audio/bgm-editorial.mp3`). */
  readonly bgm: boolean;
};

/**
 * Politik-Duell — 22 s · 60 FPS · 1080×1920 (9:16) Editorial 3D App-Promo
 *
 * Layer architecture:
 * 1. Bright Editorial Paper Backdrop (#eef1f5 + tactile grain)
 * 2. Continuous React Three Fiber Studio Stage (3D smartphone, daylight softboxes, contact shadows)
 * 3. Modular Scene Overlays on a clean Remotion Studio Track (0–4 / 4–9 / 9–14 / 14–18 / 18–22 s)
 * 4. Studio Audio Mix: Editorial BGM + Peak-Aligned CC0 Haptic Foley SFX
 */
export const PolitikDuellPromo: React.FC<PolitikDuellPromoProps> = ({ enableSfxAudio, bgm }) => {
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill>
      {/* Layer 1: Editorial Paper Studio Background (#eef1f5) */}
      <PaperBackdrop />

      {/* Layer 2: Continuous 3D Studio & Realistic Smartphone Stage */}
      <Studio3DStage />

      {/* Layer 3: Five Modular Story Scenes */}
      <Track name="Szenen">
        <Sequence name="01 Intro-Hook (0–4 s)" durationInFrames={4 * fps}>
          <Scene1IntroHook />
        </Sequence>
        <Sequence name="02 Feature 1: Alltagsproblem (4–9 s)" from={4 * fps} durationInFrames={5 * fps}>
          <Scene2FeatureProblem />
        </Sequence>
        <Sequence name="03 Feature 2: Direkt-/Blind-Duell (9–14 s)" from={9 * fps} durationInFrames={5 * fps}>
          <Scene3FeatureDuel />
        </Sequence>
        <Sequence name="04 Feature 3: Fakten (14–18 s)" from={14 * fps} durationInFrames={4 * fps}>
          <Scene4FeatureFacts />
        </Sequence>
        <Sequence name="05 Outro & CTA (18–22 s)" from={18 * fps} durationInFrames={4 * fps}>
          <Scene5OutroCta />
        </Sequence>
      </Track>

      {/* Layer 4: Studio Audio Mix (Editorial BGM + Peak-Aligned CC0 Foley SFX) */}
      <SfxPlaceholderTrack enableSfxAudio={enableSfxAudio} bgm={bgm} />
    </AbsoluteFill>
  );
};
