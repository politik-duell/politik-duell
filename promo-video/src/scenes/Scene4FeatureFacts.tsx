import React from 'react';
import { AbsoluteFill } from 'remotion';
import { EditorialHeader } from '../components/EditorialHeader';
import { SCENES } from '../design/timeline';
import { COLORS } from '../design/tokens';

/**
 * Scene 4 (14–18 s | Frames 840–1080) — Feature 3 (screen-3-aufloesung.png)
 * Calm front-focus with gentle zoom-in on the real resolution screen
 * ("6 Punkte", "Programmzitat & Belege", "KI-Entwurf").
 */
export const Scene4FeatureFacts: React.FC = () => {
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <EditorialHeader
        stepNumber="3"
        kicker="Auflösung & Belege"
        accentColor={COLORS.yellow}
        headlinePrefix="3. "
        headlineRest="Fakten statt Bauchgefühl"
        subline="Klare Punkte, Studien & echte Programmzitate"
        sceneDuration={SCENES.feature3.durationInFrames}
        enterDelay={8}
      />
    </AbsoluteFill>
  );
};
