# Haptische SFX-Platzhalter für Politik-Duell Promo

Die gesamte SFX-Choreografie ist in `src/audio/sfxCues.ts` exakt auf das 120-BPM-Raster (60 FPS) gepinnt und bereits als eigene Spur **`SFX Platzhalter (Haptik)`** in der Remotion-Studio-Timeline sichtbar.

## Dateien zum Einfügen

Lege drei dezente, realistische Foley-Aufnahmen (kein Game-UI-Bleep) in diesen Ordner:

1. `papier-rascheln.mp3` — Trockenes, kurzes Papier-Rascheln / Stimmzettel-Slide (~0,4–0,6 s)
2. `kugelschreiber-klick.mp3` — Echter Kugelschreiber-Klick oder kurzer Kuli-Strich auf Papier (~0,2–0,4 s)
3. `weicher-whoosh.mp3` — Luftiger, gedämpfter Kamera-Whoosh ohne metallisches Zischen (~0,6–0,9 s)

## Aktivieren

Setze in `src/Root.tsx` bei `PolitikDuellPromo` das `defaultProps`-Flag `enableSfxAudio: true` (oder direkt im Remotion Studio Inspector).
