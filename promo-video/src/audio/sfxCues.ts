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
    from: SCENES.intro.from + 10,
    durationInFrames: 24,
    volume: 0.44,
    src: 'audio/sfx/kugelschreiber-klick.mp3',
    action: 'Kuli-Kreuz (#1238a6) setzt ruhig in Sekunde 1 an',
  },
  {
    id: 'sfx-intro-phone-whoosh',
    kind: 'weicher-whoosh',
    label: 'SFX: Weicher Whoosh (3D-Phone Intro)',
    from: SCENES.intro.from + 128,
    durationInFrames: 56,
    volume: 0.28,
    src: 'audio/sfx/weicher-whoosh.mp3',
    action: '3D-Smartphone schwenkt ruhig aus leichter Schräglage ins Bild',
  },
  {
    id: 'sfx-feat1-push-whoosh',
    kind: 'weicher-whoosh',
    label: 'SFX: Weicher Whoosh (Makro-Anflug)',
    from: SCENES.feature1.from + 4,
    durationInFrames: 46,
    volume: 0.24,
    src: 'audio/sfx/weicher-whoosh.mp3',
    action: 'Kamera gleitet ruhig in den Makro-Winkel nah ans Display',
  },
  {
    id: 'sfx-feat1-paper-card',
    kind: 'papier-rascheln',
    label: 'SFX: Papier-Rascheln (Chips schälen sich heraus)',
    from: SCENES.feature1.from + 26,
    durationInFrames: 42,
    volume: 0.26,
    src: 'audio/sfx/papier-rascheln.mp3',
    action: 'Zwei 3D-Ursachen-Chips schälen sich als Karton-Karten aus dem Display',
  },
  {
    id: 'sfx-feat1-tap-1',
    kind: 'kugelschreiber-klick',
    label: 'SFX: Makro-Klick + Kuli-Kreuz (Ursache 1)',
    from: SCENES.feature1.from + 94,
    durationInFrames: 24,
    volume: 0.4,
    src: 'audio/sfx/kugelschreiber-klick.mp3',
    action: 'Aktiver Chip 1 sinkt gewichtet ein + Kuli-Kreuz',
  },
  {
    id: 'sfx-feat1-tap-2',
    kind: 'kugelschreiber-klick',
    label: 'SFX: Makro-Klick + Kuli-Kreuz (Ursache 2)',
    from: SCENES.feature1.from + 142,
    durationInFrames: 24,
    volume: 0.36,
    src: 'audio/sfx/kugelschreiber-klick.mp3',
    action: 'Zweiter Ursachen-Chip rastet mit Kuli-Kreuz ein',
  },
  {
    id: 'sfx-push-1-to-2',
    kind: 'papier-rascheln',
    label: 'SFX: Papier-Push (Screen 1 -> Screen 2)',
    from: 536,
    durationInFrames: 24,
    volume: 0.24,
    src: 'audio/sfx/papier-rascheln.mp3',
    action: 'Blind-Duell-Screen gleitet sauber vertikal ein',
  },
  {
    id: 'sfx-feat2-cards-paper',
    kind: 'papier-rascheln',
    label: 'SFX: Papier-Rascheln (Weg A & Weg B)',
    from: SCENES.feature2.from + 22,
    durationInFrames: 44,
    volume: 0.28,
    src: 'audio/sfx/papier-rascheln.mp3',
    action: 'Weg A & Weg B schälen sich aus dem Blind-Duell-Screen',
  },
  {
    id: 'sfx-feat2-pen-cross',
    kind: 'kugelschreiber-klick',
    label: 'SFX: Kugelschreiber-Klick (Blind-Modus)',
    from: SCENES.feature2.from + 50,
    durationInFrames: 24,
    volume: 0.34,
    src: 'audio/sfx/kugelschreiber-klick.mp3',
    action: 'Kuli-Kreuz markiert den Blind-Modus',
  },
  {
    id: 'sfx-feat2-orbit-whoosh',
    kind: 'weicher-whoosh',
    label: 'SFX: Weicher Whoosh (Orbit + 180°-Flip)',
    from: SCENES.feature2.from + 124,
    durationInFrames: 76,
    volume: 0.34,
    src: 'audio/sfx/weicher-whoosh.mp3',
    action: 'Ruhiger Kamera-Orbit & synchroner 180°-Flip zur Auflösung',
  },
  {
    id: 'sfx-push-2-to-3',
    kind: 'papier-rascheln',
    label: 'SFX: Papier-Push (Screen 2 -> Screen 3)',
    from: 836,
    durationInFrames: 24,
    volume: 0.24,
    src: 'audio/sfx/papier-rascheln.mp3',
    action: 'Auflösungs-Screen gleitet sauber vertikal ein',
  },
  {
    id: 'sfx-feat3-focus-whoosh',
    kind: 'weicher-whoosh',
    label: 'SFX: Weicher Whoosh (3D-Extrusion)',
    from: SCENES.feature3.from + 28,
    durationInFrames: 48,
    volume: 0.26,
    src: 'audio/sfx/weicher-whoosh.mp3',
    action: 'Punkte-Balken (Grüne 5,5 & SPD 6) extrudieren ruhig aus dem Display',
  },
  {
    id: 'sfx-feat3-paper-facts',
    kind: 'papier-rascheln',
    label: 'SFX: Papier-Rascheln (Beleg-Zettel)',
    from: SCENES.feature3.from + 58,
    durationInFrames: 44,
    volume: 0.28,
    src: 'audio/sfx/papier-rascheln.mp3',
    action: 'Belege-&-Programm-Karte schält sich nach vorne',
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
