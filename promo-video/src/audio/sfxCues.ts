import { SCENES } from '../design/timeline';

export type SfxKind = 'papier-rascheln' | 'kugelschreiber-klick' | 'weicher-whoosh';

export type SfxCue = {
  id: string;
  kind: SfxKind;
  label: string;
  /** Visual target peak frame (before acoustic peak-lag & AAC priming compensation) */
  targetFrame: number;
  /** Compensated Sequence.from frame so the acoustic peak hits targetFrame cleanly */
  from: number;
  /** Playback window in frames */
  durationInFrames: number;
  /** Relative gain (0..1) balanced against the -16 LUFS editorial BGM stem */
  volume: number;
  /** Relative asset path under public/ */
  src: string;
  /** Editorial action anchored to this sound */
  action: string;
};

/**
 * Pipeline timing compensation (video-shotcraft sound-design §4.6):
 * - AAC 48kHz encoder priming (~2048 samples ≈ 42.7ms ≈ 2.5f @ 60fps)
 * - Per-file measured acoustic energy peak lag (frames @ 60fps from sfx-source.py analyze)
 */
const OUTPUT_AUDIO_OFFSET_F = 2.5;

const PEAK_LAG_F: Record<string, number> = {
  'audio/sfx/kugelschreiber-klick.mp3': 3.3, // peak @ 0.055s
  'audio/sfx/kugelschreiber-klick-var.mp3': 0.9, // peak @ 0.015s
  'audio/sfx/papier-rascheln.mp3': 5.1, // peak @ 0.085s
  'audio/sfx/papier-rascheln-var.mp3': 8.7, // peak @ 0.145s
  'audio/sfx/weicher-whoosh.mp3': 2.7, // peak @ 0.045s
  'audio/sfx/weicher-whoosh-orbit.mp3': 2.7, // peak @ 0.045s
};

const sfxFrom = (targetFrame: number, src: string): number =>
  Math.max(0, Math.round(targetFrame - (PEAK_LAG_F[src] ?? 0) - OUTPUT_AUDIO_OFFSET_F));

const cue = (
  id: string,
  kind: SfxKind,
  label: string,
  targetFrame: number,
  durationInFrames: number,
  volume: number,
  src: string,
  action: string,
): SfxCue => ({
  id,
  kind,
  label,
  targetFrame,
  from: sfxFrom(targetFrame, src),
  durationInFrames,
  volume,
  src,
  action,
});

/**
 * Studio-mastered haptic SFX cue registry (CC0 Freesound foley stems with A/B variations
 * to avoid robotic repetition and exact peak-lag + AAC priming alignment).
 */
export const SFX_CUES: readonly SfxCue[] = [
  cue(
    'sfx-intro-paper',
    'papier-rascheln',
    'SFX: Schwerer Karton (Stimmzettel)',
    SCENES.intro.from + 4,
    30,
    0.42,
    'audio/sfx/papier-rascheln-var.mp3',
    'Minimalistische Stimmzettel-Karte setzt sich ins Bild',
  ),
  cue(
    'sfx-intro-pen-click',
    'kugelschreiber-klick',
    'SFX: Kugelschreiber-Klick (Intro Kuli-Kreuz)',
    SCENES.intro.from + 12,
    18,
    0.76,
    'audio/sfx/kugelschreiber-klick.mp3',
    'Kuli-Kreuz (#1238a6) setzt als Scroll-Stopper an',
  ),
  cue(
    'sfx-intro-phone-whoosh',
    'weicher-whoosh',
    'SFX: Weicher Luft-Swish (3D-Phone Intro)',
    SCENES.intro.from + 132,
    24,
    0.58,
    'audio/sfx/weicher-whoosh.mp3',
    '3D-Smartphone schwenkt ruhig aus leichter Schräglage ins Bild',
  ),
  cue(
    'sfx-feat1-push-whoosh',
    'weicher-whoosh',
    'SFX: Weicher Luft-Swish (Makro-Anflug)',
    SCENES.feature1.from + 10,
    24,
    0.48,
    'audio/sfx/weicher-whoosh.mp3',
    'Kamera gleitet ruhig in den Makro-Winkel nah ans Display',
  ),
  cue(
    'sfx-feat1-paper-card',
    'papier-rascheln',
    'SFX: Karton-Slide (Chips schälen sich heraus)',
    SCENES.feature1.from + 30,
    24,
    0.56,
    'audio/sfx/papier-rascheln.mp3',
    'Zwei 3D-Ursachen-Chips schälen sich als Karton-Karten aus dem Display',
  ),
  cue(
    'sfx-feat1-tap-1',
    'kugelschreiber-klick',
    'SFX: Makro-Klick A (Ursache 1)',
    SCENES.feature1.from + 98,
    18,
    0.72,
    'audio/sfx/kugelschreiber-klick.mp3',
    'Aktiver Chip 1 sinkt gewichtet ein + Kuli-Kreuz',
  ),
  cue(
    'sfx-feat1-tap-2',
    'kugelschreiber-klick',
    'SFX: Makro-Klick B (Ursache 2)',
    SCENES.feature1.from + 146,
    22,
    0.66,
    'audio/sfx/kugelschreiber-klick-var.mp3',
    'Zweiter Ursachen-Chip rastet mit Kuli-Kreuz-Variation ein',
  ),
  cue(
    'sfx-push-1-to-2',
    'papier-rascheln',
    'SFX: Karton-Push (Screen 1 -> Screen 2)',
    542,
    24,
    0.46,
    'audio/sfx/papier-rascheln.mp3',
    'Blind-Duell-Screen gleitet sauber vertikal ein',
  ),
  cue(
    'sfx-feat2-cards-paper',
    'papier-rascheln',
    'SFX: Schwerer Karton (Weg A & Weg B)',
    SCENES.feature2.from + 30,
    30,
    0.58,
    'audio/sfx/papier-rascheln-var.mp3',
    'Weg A & Weg B schälen sich aus dem Blind-Duell-Screen',
  ),
  cue(
    'sfx-feat2-pen-cross',
    'kugelschreiber-klick',
    'SFX: Kugelschreiber-Klick (Blind-Modus)',
    SCENES.feature2.from + 54,
    22,
    0.62,
    'audio/sfx/kugelschreiber-klick-var.mp3',
    'Kuli-Kreuz markiert den Blind-Modus',
  ),
  cue(
    'sfx-feat2-orbit-whoosh',
    'weicher-whoosh',
    'SFX: Tiefer Luft-Whoosh (Orbit + 180°-Flip)',
    SCENES.feature2.from + 132,
    32,
    0.72,
    'audio/sfx/weicher-whoosh-orbit.mp3',
    'Ruhiger Kamera-Orbit & synchroner 180°-Flip zur Auflösung',
  ),
  cue(
    'sfx-push-2-to-3',
    'papier-rascheln',
    'SFX: Karton-Push (Screen 2 -> Screen 3)',
    842,
    24,
    0.46,
    'audio/sfx/papier-rascheln.mp3',
    'Auflösungs-Screen gleitet sauber vertikal ein',
  ),
  cue(
    'sfx-feat3-focus-whoosh',
    'weicher-whoosh',
    'SFX: Weicher Luft-Swish (3D-Extrusion)',
    SCENES.feature3.from + 32,
    24,
    0.58,
    'audio/sfx/weicher-whoosh.mp3',
    'Punkte-Balken (Grüne 5,5 & SPD 6) extrudieren ruhig aus dem Display',
  ),
  cue(
    'sfx-feat3-paper-facts',
    'papier-rascheln',
    'SFX: Schwerer Karton (Beleg-Zettel)',
    SCENES.feature3.from + 68,
    30,
    0.6,
    'audio/sfx/papier-rascheln-var.mp3',
    'Belege-&-Programm-Karte schält sich nach vorne',
  ),
  cue(
    'sfx-outro-phone-exit',
    'weicher-whoosh',
    'SFX: Weicher Luft-Swish (Phone-Abgang)',
    SCENES.outro.from + 8,
    24,
    0.54,
    'audio/sfx/weicher-whoosh.mp3',
    'Smartphone gleitet sanft nach unten aus dem Bild',
  ),
  cue(
    'sfx-outro-logo-paper',
    'papier-rascheln',
    'SFX: Schwerer Karton (Outro-Logo)',
    SCENES.outro.from + 26,
    30,
    0.48,
    'audio/sfx/papier-rascheln-var.mp3',
    'Logo & Claim „Entdecken. Vergleichen. Hinterfragen.“ erscheinen',
  ),
  cue(
    'sfx-outro-badge-click',
    'kugelschreiber-klick',
    'SFX: Kugelschreiber-Klick (CTA-Badge)',
    SCENES.outro.from + 58,
    18,
    0.72,
    'audio/sfx/kugelschreiber-klick.mp3',
    'Stimmblau-Badge „politik-duell.de“ rastet ein',
  ),
] as const;

export const BGM_ASSET = 'audio/bgm-editorial.mp3';
