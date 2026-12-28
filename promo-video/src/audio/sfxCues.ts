import { SCENES } from '../design/timeline';

export type SfxKind = 'papier-rascheln' | 'kugelschreiber-klick' | 'weicher-whoosh';

export type SfxCue = {
  id: string;
  kind: SfxKind;
  label: string;
  /** Exact target frame pinned relative to scene start (video-shotcraft S2/S4.5) */
  from: number;
  /** Playback window in frames */
  durationInFrames: number;
  /** Suggested relative gain (0..1) once audio files are dropped into public/audio/sfx/ */
  volume: number;
  /** Relative asset path under public/ */
  src: string;
  /** Editorial action anchored to this sound */
  action: string;
};

/**
 * Declarative haptic SFX cue registry (video-shotcraft sound-design S2).
 * Place matching subtle foley recordings in `public/audio/sfx/` and flip
 * `enableSfxAudio` to `true` in Root.tsx defaultProps to activate audio playback.
 */
export const SFX_CUES: readonly SfxCue[] = [
  {
    id: 'sfx-intro-paper',
    kind: 'papier-rascheln',
    label: 'SFX: Papier-Rascheln (Stimmzettel)',
    from: SCENES.intro.from + 6,
    durationInFrames: 34,
    volume: 0.36,
    src: 'audio/sfx/papier-rascheln.mp3',
    action: 'Minimalistische Stimmzettel-Karte gleitet ins Bild',
  },
  {
    id: 'sfx-intro-pen-click',
    kind: 'kugelschreiber-klick',
    label: 'SFX: Kugelschreiber-Klick (Kuli-Kreuz)',
    from: SCENES.intro.from + 16,
    durationInFrames: 24,
    volume: 0.46,
    src: 'audio/sfx/kugelschreiber-klick.mp3',
    action: 'Kuli-Kreuz (#1238a6) setzt sofort in Sekunde 1 an',
  },
  {
    id: 'sfx-intro-phone-whoosh',
    kind: 'weicher-whoosh',
    label: 'SFX: Weicher Whoosh (3D-Phone Intro)',
    from: SCENES.intro.from + 112,
    durationInFrames: 54,
    volume: 0.32,
    src: 'audio/sfx/weicher-whoosh.mp3',
    action: '3D-Smartphone schwenkt elegant aus Schräglage ins Bild',
  },
  {
    id: 'sfx-feat1-push-whoosh',
    kind: 'weicher-whoosh',
    label: 'SFX: Weicher Whoosh (Kamera-Fahrt)',
    from: SCENES.feature1.from + 2,
    durationInFrames: 42,
    volume: 0.26,
    src: 'audio/sfx/weicher-whoosh.mp3',
    action: 'Kamera fährt nah an screen-1-problem.png heran',
  },
  {
    id: 'sfx-feat1-paper-card',
    kind: 'papier-rascheln',
    label: 'SFX: Papier-Rascheln (Feature 1)',
    from: SCENES.feature1.from + 12,
    durationInFrames: 28,
    volume: 0.24,
    src: 'audio/sfx/papier-rascheln.mp3',
    action: 'Headline „1. Euer Alltagsproblem eingeben“ erscheint',
  },
  {
    id: 'sfx-feat1-tap-1',
    kind: 'kugelschreiber-klick',
    label: 'SFX: Tap-Klick (Ursache 1)',
    from: SCENES.feature1.from + 76,
    durationInFrames: 18,
    volume: 0.34,
    src: 'audio/sfx/kugelschreiber-klick.mp3',
    action: 'Tap-Impuls auf gewählte Miet-Ursache 1',
  },
  {
    id: 'sfx-feat1-tap-2',
    kind: 'kugelschreiber-klick',
    label: 'SFX: Tap-Klick (Ursache 2)',
    from: SCENES.feature1.from + 134,
    durationInFrames: 18,
    volume: 0.32,
    src: 'audio/sfx/kugelschreiber-klick.mp3',
    action: 'Tap-Impuls auf gewählte Miet-Ursache 2',
  },
  {
    id: 'sfx-feat2-orbit-whoosh',
    kind: 'weicher-whoosh',
    label: 'SFX: Weicher Whoosh (3D-Orbit)',
    from: SCENES.feature2.from,
    durationInFrames: 56,
    volume: 0.38,
    src: 'audio/sfx/weicher-whoosh.mp3',
    action: 'Dynamischer 3D-Kameraschwenk (Orbit) auf screen-2-duell.png',
  },
  {
    id: 'sfx-feat2-pen-cross',
    kind: 'kugelschreiber-klick',
    label: 'SFX: Kugelschreiber-Klick (Vordergrund-Kreuz)',
    from: SCENES.feature2.from + 88,
    durationInFrames: 26,
    volume: 0.4,
    src: 'audio/sfx/kugelschreiber-klick.mp3',
    action: 'Dezentes Kuli-Kreuz-Highlight im Vordergrund',
  },
  {
    id: 'sfx-feat3-focus-whoosh',
    kind: 'weicher-whoosh',
    label: 'SFX: Weicher Whoosh (Front-Fokus)',
    from: SCENES.feature3.from,
    durationInFrames: 44,
    volume: 0.28,
    src: 'audio/sfx/weicher-whoosh.mp3',
    action: 'Ruhiger Front-Fokus auf screen-3-aufloesung.png',
  },
  {
    id: 'sfx-feat3-paper-facts',
    kind: 'papier-rascheln',
    label: 'SFX: Papier-Rascheln (Fakten-Overlay)',
    from: SCENES.feature3.from + 16,
    durationInFrames: 28,
    volume: 0.24,
    src: 'audio/sfx/papier-rascheln.mp3',
    action: 'Headline „3. Fakten statt Bauchgefühl“ blendet ruhig ein',
  },
  {
    id: 'sfx-outro-phone-exit',
    kind: 'weicher-whoosh',
    label: 'SFX: Weicher Whoosh (Phone-Abgang)',
    from: SCENES.outro.from,
    durationInFrames: 46,
    volume: 0.3,
    src: 'audio/sfx/weicher-whoosh.mp3',
    action: 'Smartphone gleitet sanft nach unten aus dem Bild',
  },
  {
    id: 'sfx-outro-logo-paper',
    kind: 'papier-rascheln',
    label: 'SFX: Papier-Rascheln (Outro-Logo)',
    from: SCENES.outro.from + 22,
    durationInFrames: 32,
    volume: 0.3,
    src: 'audio/sfx/papier-rascheln.mp3',
    action: 'Logo & Claim „Entdecken. Vergleichen. Hinterfragen.“ erscheinen',
  },
  {
    id: 'sfx-outro-badge-click',
    kind: 'kugelschreiber-klick',
    label: 'SFX: Kugelschreiber-Klick (CTA-Badge)',
    from: SCENES.outro.from + 58,
    durationInFrames: 24,
    volume: 0.38,
    src: 'audio/sfx/kugelschreiber-klick.mp3',
    action: 'Stimmblau-Badge „politik-duell.de“ rastet ein',
  },
] as const;
