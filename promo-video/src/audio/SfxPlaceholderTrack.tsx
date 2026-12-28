import React from 'react';
import { Audio } from '@remotion/media';
import { Sequence, staticFile, Track } from 'remotion';
import { SFX_CUES, type SfxKind } from './sfxCues';

export type SfxPlaceholderTrackProps = {
  /**
   * Set to `true` once real audio files (`papier-rascheln.mp3`,
   * `kugelschreiber-klick.mp3`, `weicher-whoosh.mp3`) are placed in
   * `public/audio/sfx/`. Kept `false` by default so Studio runs cleanly with zero 404s.
   */
  enableSfxAudio: boolean;
};

const TRACK_GROUPS: readonly { kind: SfxKind; name: string }[] = [
  { kind: 'weicher-whoosh', name: 'SFX: Weicher Whoosh' },
  { kind: 'papier-rascheln', name: 'SFX: Papier-Rascheln' },
  { kind: 'kugelschreiber-klick', name: 'SFX: Kugelschreiber-Klick' },
];

/**
 * Studio-visible haptic SFX placeholder tracks (video-shotcraft S2).
 * Split by foley material so each track stays strictly non-overlapping in Studio.
 */
export const SfxPlaceholderTrack: React.FC<SfxPlaceholderTrackProps> = ({ enableSfxAudio }) => {
  return (
    <>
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
              {enableSfxAudio ? (
                <Audio src={staticFile(cue.src)} volume={cue.volume} />
              ) : null}
            </Sequence>
          ))}
        </Track>
      ))}
    </>
  );
};
