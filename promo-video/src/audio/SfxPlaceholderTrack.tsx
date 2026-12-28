import React from 'react';
import { Audio } from '@remotion/media';
import { interpolate, Sequence, staticFile, Track } from 'remotion';
import { BGM_ASSET, SFX_CUES, type SfxKind } from './sfxCues';

export type SfxPlaceholderTrackProps = {
  /** Aktiviert die gemasterten CC0-Foley-SFX aus `public/audio/sfx/`. */
  enableSfxAudio: boolean;
  /** Aktiviert das Editorial-Musikbett (`public/audio/bgm-editorial.mp3`) mit automatischem Ducking. */
  bgm: boolean;
};

const TRACK_GROUPS: readonly { kind: SfxKind; name: string }[] = [
  { kind: 'weicher-whoosh', name: 'SFX: Weicher Whoosh' },
  { kind: 'papier-rascheln', name: 'SFX: Papier-Rascheln' },
  { kind: 'kugelschreiber-klick', name: 'SFX: Kugelschreiber-Klick' },
];

const DUCK_FRAMES = SFX_CUES.filter((c) => c.kind === 'kugelschreiber-klick').map(
  (c) => c.targetFrame,
);

/**
 * Computes studio-grade frame-exact BGM volume envelope:
 * - Slightly tucked during Intro Kuli-Kreuz (0..2.1s) so pen click stops the scroll
 * - Opens cleanly on groove drop-in as 3D phone sweeps in (2.2s)
 * - Subtle breath dip during Feature 2 180° flip (11.0–12.4s) for tactile reveal contrast
 * - Automatic -2.4 dB micro-ducking around every ballpoint pen click transient
 */
const getBgmVolume = (frame: number): number => {
  // Base musical arc across the 22s spot (1320f @ 60fps)
  let base = 0.56;
  if (frame < 138) {
    base = interpolate(frame, [0, 12, 118, 138], [0.34, 0.42, 0.44, 0.58], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  } else if (frame >= 654 && frame <= 754) {
    // Subtle studio "breath" during the 180° card flip, lifting back cleanly on party reveal
    base = interpolate(frame, [654, 686, 728, 754], [0.58, 0.44, 0.44, 0.6], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  } else if (frame > 754 && frame < 1260) {
    base = 0.58;
  } else if (frame >= 1260) {
    // Gentle floor polish after the natural button-ending tail (~21.0..22.0s)
    base = interpolate(frame, [1260, 1320], [0.58, 0.0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  }

  // Smooth -2.4 dB micro-ducking (~0.76x) around each Kuli-Kreuz click transient
  let duck = 1.0;
  for (const target of DUCK_FRAMES) {
    const dist = Math.abs(frame - target);
    if (dist < 10) {
      const dip = 1 - 0.24 * (1 - dist / 10);
      if (dip < duck) duck = dip;
    }
  }

  return base * duck;
};

/**
 * Studio audio mixer tracks:
 * 1. Editorial BGM with dynamic narrative envelope & click micro-ducking (`bgm` toggleable)
 * 2. Three clean non-overlapping haptic Foley SFX tracks (`enableSfxAudio` toggleable)
 */
export const SfxPlaceholderTrack: React.FC<SfxPlaceholderTrackProps> = ({
  enableSfxAudio,
  bgm,
}) => {
  return (
    <>
      {bgm ? (
        <Track name="BGM: Editorial Groove">
          <Sequence name="BGM: Close Up (Studio Cut 22s)" durationInFrames={1320} layout="none">
            <Audio src={staticFile(BGM_ASSET)} volume={getBgmVolume} />
          </Sequence>
        </Track>
      ) : null}

      {TRACK_GROUPS.map((group) => (
        <Track key={group.kind} name={group.name}>
          {SFX_CUES.filter((cue) => cue.kind === group.kind).map((cue) => (
            <Sequence
              key={cue.id}
              name={cue.label}
              from={cue.from}
              durationInFrames={cue.durationInFrames}
              layout="none"
            >
              {enableSfxAudio ? <Audio src={staticFile(cue.src)} volume={cue.volume} /> : null}
            </Sequence>
          ))}
        </Track>
      ))}
    </>
  );
};
