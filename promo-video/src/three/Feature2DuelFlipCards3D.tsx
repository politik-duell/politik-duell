import React from 'react';
import * as THREE from 'three';
import { interpolate, useCurrentFrame } from 'remotion';
import { EASE, progress } from '../design/motion';
import { SCENES } from '../design/timeline';
import { COLORS } from '../design/tokens';
import { PHONE_METRICS } from './cardGeometry';
import { PeelCardMesh } from './PeelCardMesh';
import { rectToPhoneSpace, rectToWebGLUv, SCREEN_RECTS, type ScreenRect } from './screenLayout';

const CARD_DEPTH = 0.036; // ~2.2mm heavy ballot cardstock thickness

type DuelPeelFlipCardProps = {
  side: 'left' | 'right';
  frontRect: ScreenRect;
  backRect: ScreenRect;
  texBlind: THREE.Texture;
  texAufgeloest: THREE.Texture;
  accentColor: string;
  peelStart: number;
  targetY: number;
  /** Syncs flush seated revealed cards cleanly with the Feature 2 -> Feature 3 screen crossfade */
  screenFadeOut: number;
  sheenPos: number;
  sheenIntensity: number;
};

const DuelPeelFlipCard: React.FC<DuelPeelFlipCardProps> = ({
  side,
  frontRect,
  backRect,
  texBlind,
  texAufgeloest,
  accentColor,
  peelStart,
  targetY,
  screenFadeOut,
  sheenPos,
  sheenIntensity,
}) => {
  const frame = useCurrentFrame();
  const base = SCENES.feature2.from; // 540
  const dir = side === 'left' ? -1 : 1;

  const origin = rectToPhoneSpace(frontRect);
  const frontUv = rectToWebGLUv(frontRect);

  const backSpace = rectToPhoneSpace(backRect);
  const backAspect = backSpace.w / backSpace.h;
  const backUv = rectToWebGLUv(backRect);

  // Strictly inside Instagram Reels right-side Safe Zone (x <= 945) with bold reveal legibility!
  const targetScale = 0.87;
  const targetX = dir * 0.225;

  // 1) Unified silky 52-frame peel & glide (SAME timing family EASE.cinema -> reads as ONE fluid gesture!)
  const peelIn = progress(frame, peelStart, peelStart + 52, EASE.cinema);
  // Lateral spread follows the peel seamlessly so the card peels free first and glides smoothly outward
  const spreadIn = progress(frame, peelStart + 8, peelStart + 58, EASE.cinema);

  // 2) Calm reading hold on anonymous Weg A & Weg B (f=622..664 = 0.70 s!)
  // 3) Majestic, weighted 78-frame (1.30 s) synchronized 180° 3D flip paired with slow studio orbit!
  const flipT = progress(frame, base + 124, base + 202, EASE.cinema); // f=664..742
  const flipAngle = flipT * Math.PI;
  const flipArcZ = Math.sin(flipT * Math.PI) * 0.25;

  // 4) Generous 1.03 s rock-steady reading hold on revealed 6 Punkte SPD & 4 Punkte Grüne (f=742..800!)
  // 5) Smooth unhurried symmetric wave return flush directly back into the exact Weg A / Weg B slots
  const retDelay = side === 'right' ? 0 : 4;
  const returnT = progress(frame, base + 258 + retDelay, base + 292 + retDelay, EASE.smooth);
  const spreadFactor = Math.max(0, spreadIn * (1 - returnT));
  const peelProgress = Math.max(
    0,
    peelIn * (1 - progress(frame, base + 264 + retDelay, base + 294 + retDelay, EASE.smooth)),
  );

  // Stay 100% OPAQUE during peel, flip, and flush landing; clip cleanly behind incoming push-wipe!
  const enterOpaque = frame >= peelStart ? 1 : 0;
  const opacity = enterOpaque;

  if (opacity <= 0.004 || screenFadeOut >= 0.998) {
    return null;
  }

  const clipBelowPhoneY =
    screenFadeOut > 0.001 ? (screenFadeOut - 0.5) * PHONE_METRICS.screenH : -10;

  const posX = interpolate(spreadFactor, [0, 1], [origin.cx, targetX]);
  const posY = interpolate(spreadFactor, [0, 1], [origin.cy, targetY]);
  const uniformScale = interpolate(spreadFactor, [0, 1], [1, targetScale]);
  const depthScaleZ = Math.max(0.02, Math.min(1, peelProgress * 4.5));

  const liftZ = 0.24 * Math.max(0.2, spreadFactor) + flipArcZ * (1 - returnT);

  const peelTilt = -dir * Math.sin(peelProgress * Math.PI) * 0.08;
  const fanYaw = -dir * 0.085 * spreadFactor * Math.cos(flipAngle);
  const rotY = flipAngle + fanYaw + peelTilt;
  const rotZ = -dir * 0.018 * spreadFactor * Math.cos(flipAngle);

  const shadowFlipWidth = Math.max(0.18, Math.abs(Math.cos(flipAngle)));
  const revealed = flipT > 0.5;

  return (
    <PeelCardMesh
      width={origin.w}
      height={origin.h}
      depth={CARD_DEPTH}
      cornerRadius={0.028}
      position={[posX, posY]}
      rotation={[0, rotY, rotZ]}
      scale={[uniformScale, uniformScale, depthScaleZ]}
      peelProgress={peelProgress}
      peelDirection={side === 'left' ? 'left' : 'right'}
      curlAmplitude={0.095}
      curlSign={revealed ? -1 : 1}
      liftZ={liftZ}
      frontTexture={texBlind}
      frontUvRect={frontUv}
      backTexture={texAufgeloest}
      backUvRect={backUv}
      backAspect={backAspect}
      edgeColor={revealed ? '#cfd9ea' : '#e2e7f0'}
      borderColor={revealed ? accentColor : COLORS.ink}
      borderStrength={Math.max(revealed ? 0.9 : 0, Math.min(1, peelProgress * 1.35) * 0.78)}
      opacity={opacity}
      showSlotShadow
      slotShadowCenter={[origin.cx, origin.cy]}
      slotShadowOpacity={1.05}
      shadowFlipWidth={shadowFlipWidth}
      clipBelowPhoneY={clipBelowPhoneY}
      wipeDim={screenFadeOut}
      sheenPos={sheenPos}
      sheenIntensity={sheenIntensity}
    />
  );
};

export type Feature2DuelFlipCards3DProps = {
  texBlind: THREE.Texture;
  texAufgeloest: THREE.Texture;
  screenMix23: number;
  sheenPos: number;
  sheenIntensity: number;
};

/**
 * Feature 2 (9–14 s | Global Frames 540–840) — Serene Studio Peel + Slow 180° Cardstock Flip
 * Underlying `screen-2-blind-duell.png` stays 100% static (ZERO background double-exposure!).
 * Both cards peel out, flip 180° to real resolution faces, seat flush opaque into their exact
 * Weg A / Weg B slots, and clip cleanly behind the incoming Feature 3 vertical push-wipe.
 */
export const Feature2DuelFlipCards3D: React.FC<Feature2DuelFlipCards3DProps> = ({
  texBlind,
  texAufgeloest,
  screenMix23,
  sheenPos,
  sheenIntensity,
}) => {
  const frame = useCurrentFrame();
  const base = SCENES.feature2.from; // 540

  if (frame < base + 18 || screenMix23 >= 0.998) {
    return null;
  }

  return (
    <group>
      <DuelPeelFlipCard
        side="left"
        frontRect={SCREEN_RECTS.feat2WegAFront}
        backRect={SCREEN_RECTS.feat2WegABack}
        texBlind={texBlind}
        texAufgeloest={texAufgeloest}
        accentColor={COLORS.blue}
        peelStart={base + 22} // f=562..614
        targetY={0.44}
        screenFadeOut={screenMix23}
        sheenPos={sheenPos}
        sheenIntensity={sheenIntensity}
      />
      <DuelPeelFlipCard
        side="right"
        frontRect={SCREEN_RECTS.feat2WegBFront}
        backRect={SCREEN_RECTS.feat2WegBBack}
        texBlind={texBlind}
        texAufgeloest={texAufgeloest}
        accentColor={COLORS.green}
        peelStart={base + 28} // f=568..620
        targetY={-0.02}
        screenFadeOut={screenMix23}
        sheenPos={sheenPos}
        sheenIntensity={sheenIntensity}
      />
    </group>
  );
};
