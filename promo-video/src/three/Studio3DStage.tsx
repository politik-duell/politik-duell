import React, { Suspense, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { ThreeCanvas } from '@remotion/three';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { getStudioPose, type StudioPose } from './cameraChoreography';
import { SmartphoneModel } from './SmartphoneModel';

/**
 * Deterministic camera controller synced directly to Remotion's current frame.
 * Never uses useFrame() so rendering is 100% frame-exact.
 */
const DeterministicCamera: React.FC<{
  camPos: [number, number, number];
  camLookAt: [number, number, number];
}> = ({ camPos, camLookAt }) => {
  const { camera } = useThree();
  camera.position.set(camPos[0], camPos[1], camPos[2]);
  if (camera instanceof THREE.PerspectiveCamera && camera.fov !== 34) {
    camera.fov = 34;
    camera.updateProjectionMatrix();
  }
  camera.lookAt(camLookAt[0], camLookAt[1], camLookAt[2]);
  return null;
};

/**
 * Soft editorial daylight contact shadow directly below & behind the smartphone.
 * Tinted with cool slate-ink (#1a2233) so it blends naturally onto #eef1f5 paper.
 */
const EditorialContactShadow: React.FC<{ pose: StudioPose }> = ({ pose }) => {
  const shadowTexture = useMemo(() => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(
        size / 2,
        size / 2,
        size * 0.04,
        size / 2,
        size / 2,
        size * 0.49,
      );
      grad.addColorStop(0, 'rgba(26, 34, 51, 0.34)');
      grad.addColorStop(0.32, 'rgba(26, 34, 51, 0.16)');
      grad.addColorStop(0.68, 'rgba(26, 34, 51, 0.045)');
      grad.addColorStop(1, 'rgba(26, 34, 51, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }, []);

  useEffect(() => {
    return () => {
      shadowTexture.dispose();
    };
  }, [shadowTexture]);

  if (pose.shadowOpacity <= 0.001) {
    return null;
  }

  // Soft floor contact shadow + subtle wall ambient shadow behind phone
  const rotStretch = 1 + Math.abs(pose.phoneRot[1]) * 0.45;
  const shadowX = pose.phonePos[0] - pose.phoneRot[1] * 0.12;

  return (
    <group>
      {/* Ground contact shadow under bottom edge */}
      <mesh
        position={[shadowX, -1.72, -0.05]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[1.52 * rotStretch, 0.72, 1]}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={shadowTexture}
          transparent
          opacity={pose.shadowOpacity * 0.82}
          depthWrite={false}
        />
      </mesh>

      {/* Ultra-soft backdrop ambient occlusion halo behind chassis */}
      <mesh
        position={[pose.phonePos[0] - pose.phoneRot[1] * 0.18, pose.phonePos[1] - 0.06, -0.42]}
        scale={[1.72, 2.88, 1]}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={shadowTexture}
          transparent
          opacity={pose.shadowOpacity * 0.42}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};

export const Studio3DStage: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const pose = getStudioPose(frame);

  return (
    <ThreeCanvas
      width={width}
      height={height}
      camera={{ fov: 34, near: 0.1, far: 50, position: pose.camPos }}
      gl={{
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.04,
      }}
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
      }}
    >
      <DeterministicCamera camPos={pose.camPos} camLookAt={pose.camLookAt} />

      {/* Bright Editorial Daylight Studio Lighting (no dark mode!) */}
      <hemisphereLight args={['#ffffff', '#dce4f0', 1.45]} />
      <directionalLight position={[3.6, 4.8, 5.2]} intensity={1.75} color="#fffdf9" />
      <directionalLight position={[-4.4, 2.2, 3.4]} intensity={0.95} color="#e4ebfb" />
      <directionalLight position={[0.4, 3.4, -4.5]} intensity={1.15} color="#ffffff" />

      {/* Procedural daylight softbox environment for authentic glass & titanium reflections */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#ffffff"
          scale={[6, 2.5, 1]}
          position={[0, 4.5, 2]}
          rotation={[Math.PI / 2.6, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.9}
          color="#f7faff"
          scale={[1.8, 6.5, 1]}
          position={[-4.5, 1.0, 2.5]}
          rotation={[0, Math.PI / 3.2, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.4}
          color="#e4ebfb"
          scale={[2.2, 5.5, 1]}
          position={[4.5, 0.5, 2.2]}
          rotation={[0, -Math.PI / 3.0, 0]}
        />
        <Lightformer
          form="ring"
          intensity={0.9}
          color="#ffffff"
          scale={[4, 4, 1]}
          position={[0, 0, -4.5]}
        />
      </Environment>

      <EditorialContactShadow pose={pose} />

      <Suspense fallback={null}>
        <SmartphoneModel
          position={pose.phonePos}
          rotation={pose.phoneRot}
          visibility={pose.phoneVisibility}
          screenMix12={pose.screenMix12}
          screenMix23={pose.screenMix23}
          sheenPos={pose.sheenPos}
          sheenIntensity={pose.sheenIntensity}
          tap1Progress={pose.tap1Progress}
          tap2Progress={pose.tap2Progress}
          duellFocus={pose.duellFocus}
          factsFocus={pose.factsFocus}
        />
      </Suspense>
    </ThreeCanvas>
  );
};
