import React from 'react';
import { AbsoluteFill } from 'remotion';
import { EditorialHeader } from '../components/EditorialHeader';
import { SCENES } from '../design/timeline';
import { COLORS } from '../design/tokens';

/**
 * Scene 2 (4–9 s | Frames 240–540) — Feature 1 (screen-1-problem.png)
 * Camera glides close to the 3D smartphone display while the top editorial overlay
 * introduces Step 1 cleanly above the phone.
 */
export const Scene2FeatureProblem: React.FC = () => {
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <EditorialHeader
        stepNumber="1"
        kicker="Alltagsproblem"
        accentColor={COLORS.blue}
        headlinePrefix="1. "
        headlineRest="Euer Alltagsproblem eingeben"
        subline="Ursachen per Antippen wählen"
        sceneDuration={SCENES.feature1.durationInFrames}
        enterDelay={8}
      />
    </AbsoluteFill>
  );
};
