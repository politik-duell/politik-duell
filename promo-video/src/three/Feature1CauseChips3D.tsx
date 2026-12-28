import React from 'react';
import * as THREE from 'three';
import { interpolate, useCurrentFrame } from 'remotion';
import { EASE, progress } from '../design/motion';
import { SCENES } from '../design/timeline';
import { COLORS } from '../design/tokens';
import { BallotCross3D } from './BallotCross3D';
import { PHONE_METRICS } from './cardGeometry';
import { PeelCardMesh } from './PeelCardMesh';
import { rectToPhoneSpace, rectToWebGLUv, SCREEN_RECTS, type ScreenRect } from './screenLayout';

const CHIP_DEPTH = 0.034; // ~2.1mm heavy Stimmzettel-Karton thickness

type CausePeelChipProps = {
  rect: ScreenRect;
  texOffen: THREE.Texture;
  peelStart: number;
  pressStart: number;
  maxLiftZ: number;
  retractStart: number;
  retractEnd: number;
  crossOffset: [number, number];
  /** Syncs flush seated chips cleanly with the Feature 1 -> Feature 2 screen transition */
  screenFadeOut: number;
  sheenPos: number;
  sheenIntensity: number;
};

const CausePeelChip: React.FC<CausePeelChipProps> = ({
  rect,
  texOffen,
  peelStart,
  pressStart,
  maxLiftZ,
  retractStart,
  retractEnd,
  crossOffset,
  screenFadeOut,
  sheenPos,
  sheenIntensity,
}) => {
  const frame = useCurrentFrame();

  const { cx, cy, w, h } = rectToPhoneSpace(rect);
  const uvRect = rectToWebGLUv(rect);

  // 1) Luxurious 48-frame cardstock peel wave out -> rolls smoothly back flush to z=0!
  const peelIn = progress(frame, peelStart, peelStart + 48, EASE.cinema);
  const peelOut = progress(frame, retractStart, retractEnd, EASE.cinema);
  const peelProgress = Math.max(0, peelIn * (1 - peelOut));

  // 2) Weighted mechanical detent press (16f push-in -> 28f weighted return, zero jitter!)
  const pressDown = progress(frame, pressStart, pressStart + 16, EASE.out);
  const pressReturn = progress(frame, pressStart + 18, pressStart + 46, EASE.glide);
  const pressDepth = Math.max(0, pressDown - pressReturn);

  // Stay 100% OPAQUE throughout peel, press, and flush landing; clip cleanly behind incoming push-wipe!
  const enterOpaque = frame >= peelStart ? 1 : 0;
  const opacity = enterOpaque;

  if (opacity <= 0.004 || screenFadeOut >= 0.998) {
    return null;
  }

  const clipBelowPhoneY =
    screenFadeOut > 0.001 ? (screenFadeOut - 0.5) * PHONE_METRICS.screenH : -10;

  const selectT = progress(frame, pressStart + 8, pressStart + 24, EASE.out);
  const stroke1 = progress(frame, pressStart + 10, pressStart + 24, EASE.pen);
  const stroke2 = progress(frame, pressStart + 21, pressStart + 36, EASE.pen);

  const liftZ = Math.max(0.0, maxLiftZ - pressDepth * (maxLiftZ * 0.68));
  // Flatten slab thickness smoothly to 0.02 at z=0 so front face sits 100% flush with OLED (0px parallax!)
  const depthScaleZ = Math.max(0.02, Math.min(1, peelProgress * 4.5));

  // Subtle physical leading-edge lift angle during active peel wave (relaxes flat at peel=1!)
  const peelLiftTiltY = Math.sin(peelProgress * Math.PI) * 0.085;
  const scaleXY = 1 - pressDepth * 0.022;
  const rotX = pressDepth * 0.044;
  const edgeColor = selectT > 0.5 ? '#8ca8e8' : '#dde3ed';

  // Crisp ballot checkbox sized strictly inside Chip 1's right white margin (clears "gibt" & right border!)
  const boxScale = Math.min(h * 0.36, 0.038);
  const crossX = w * crossOffset[0];
  const crossY = h * crossOffset[1];
  const crossPhoneY = cy + crossY;
  const crossWipeKeep =
    screenFadeOut <= 0.001
      ? 1
      : interpolate(
          clipBelowPhoneY,
          [crossPhoneY - boxScale * 0.5, crossPhoneY + boxScale * 0.5],
          [1, 0],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
        );
  const crossOpacity = opacity * crossWipeKeep;

  return (
    <PeelCardMesh
      width={w}
      height={h}
      depth={CHIP_DEPTH}
      cornerRadius={0.14}
      position={[cx, cy]}
      rotation={[rotX, peelLiftTiltY, 0]}
      scale={[scaleXY, scaleXY, depthScaleZ]}
      peelProgress={peelProgress}
      peelDirection="left"
      curlAmplitude={0.098}
      liftZ={liftZ}
      frontTexture={texOffen}
      frontUvRect={uvRect}
      paperSelectMix={selectT}
      edgeColor={edgeColor}
      borderColor={selectT > 0.35 ? COLORS.blue : '#b9c4d6'}
      borderStrength={Math.max(selectT * 0.9, Math.min(1, peelProgress * 1.35) * 0.5)}
      pressShade={pressDepth}
      opacity={opacity}
      showSlotShadow
      slotShadowCenter={[cx, cy]}
      slotShadowOpacity={1.08 + pressDepth * 0.35}
      clipBelowPhoneY={clipBelowPhoneY}
      wipeDim={screenFadeOut}
      sheenPos={sheenPos}
      sheenIntensity={sheenIntensity}
    >
      {selectT > 0.02 && crossOpacity > 0.01 && (
        <group
          position={[crossX, crossY, CHIP_DEPTH / 2 + 0.0014 / depthScaleZ]}
          scale={[1, 1, 1 / depthScaleZ]}
        >
          <mesh renderOrder={15}>
            <planeGeometry args={[boxScale * 1.18, boxScale * 1.18]} />
            <meshBasicMaterial
              color={COLORS.blue}
              transparent
              opacity={selectT * crossOpacity}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, 0, 0.0004]} renderOrder={16}>
            <planeGeometry args={[boxScale * 0.96, boxScale * 0.96]} />
            <meshBasicMaterial
              color="#ffffff"
              transparent
              opacity={selectT * crossOpacity}
              toneMapped={false}
            />
          </mesh>
          <BallotCross3D
            position={[0, 0, 0.001]}
            size={boxScale * 0.86}
            stroke1={stroke1}
            stroke2={stroke2}
            opacity={crossOpacity}
            color={COLORS.kuliBlue}
          />
        </group>
      )}
    </PeelCardMesh>
  );
};

export type Feature1CauseChips3DProps = {
  texOffen: THREE.Texture;
  screenMix12: number;
  sheenPos: number;
  sheenIntensity: number;
};

/**
 * Feature 1 (4–9 s | Global Frames 240–540) — Calm Studio Makro-Peel & Detent Press
 * Both chips peel seamlessly out of static `screen-1-ursachen-offen.png` (ZERO shifting of neighboring
 * rows!), stay 100% opaque as they roll flush back into their exact slots in selected `#e4ebfb / #1f4bb8`
 * state, and transition smoothly together with the full display into Feature 2.
 */
export const Feature1CauseChips3D: React.FC<Feature1CauseChips3DProps> = ({
  texOffen,
  screenMix12,
  sheenPos,
  sheenIntensity,
}) => {
  const frame = useCurrentFrame();
  const base = SCENES.feature1.from; // 240

  if (frame < base + 20 || screenMix12 >= 0.998) {
    return null;
  }

  return (
    <group>
      <CausePeelChip
        rect={SCREEN_RECTS.feat1Chip1Offen}
        texOffen={texOffen}
        peelStart={base + 26} // f=266..314
        pressStart={base + 94} // f=334..380
        maxLiftZ={0.172}
        retractStart={base + 252} // f=492..532
        retractEnd={base + 292}
        crossOffset={[0.466, 0.0]}
        screenFadeOut={screenMix12}
        sheenPos={sheenPos}
        sheenIntensity={sheenIntensity}
      />
      <CausePeelChip
        rect={SCREEN_RECTS.feat1Chip2Offen}
        texOffen={texOffen}
        peelStart={base + 36} // f=276..324
        pressStart={base + 142} // f=382..428 -> 1.10s calm reading hold!
        maxLiftZ={0.145}
        retractStart={base + 256} // f=496..534
        retractEnd={base + 294}
        crossOffset={[0.452, -0.2]}
        screenFadeOut={screenMix12}
        sheenPos={sheenPos}
        sheenIntensity={sheenIntensity}
      />
    </group>
  );
};
