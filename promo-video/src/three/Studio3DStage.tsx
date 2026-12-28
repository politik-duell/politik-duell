import React, { useEffect, useMemo } from 'react';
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
      {/* Ground contact shadow under bottom edge — deeper multi-layer studio anchor */}
      <mesh
        position={[shadowX, -1.72, -0.05]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[1.65 * rotStretch, 0.82, 1]}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={shadowTexture}
          transparent
          opacity={pose.shadowOpacity * 0.94}
          depthWrite={false}
        />
      </mesh>

      {/* Soft studio backdrop ambient occlusion halo behind smartphone silhouette */}
      <mesh
        position={[pose.phonePos[0] - pose.phoneRot[1] * 0.22, pose.phonePos[1] - 0.08, -0.44]}
        scale={[1.82, 2.98, 1]}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={shadowTexture}
          transparent
          opacity={pose.shadowOpacity * 0.56}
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

      {/* Bright Editorial Daylight Studio Lighting (calibrated for sculpted bevels & softbox rim reflections) */}
      <hemisphereLight args={['#ffffff', '#d8e1ef', 1.4]} />
      <directionalLight position={[3.8, 5.2, 5.4]} intensity={2.05} color="#fffcf7" />
      <directionalLight position={[-4.6, 2.4, 3.6]} intensity={1.08} color="#dfe8fb" />
      <directionalLight position={[0.4, 3.6, -4.6]} intensity={1.35} color="#ffffff" />

      {/* High-contrast daylight studio softbox rig for crisp glass specular & brushed titanium chamfers */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={3.0}
          color="#ffffff"
          scale={[6.5, 2.6, 1]}
          position={[0.4, 4.6, 2.2]}
          rotation={[Math.PI / 2.5, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#f7faff"
          scale={[1.5, 7.2, 1]}
          position={[-4.4, 1.2, 2.4]}
          rotation={[0, Math.PI / 3.1, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.9}
          color="#e4ebfb"
          scale={[2.0, 6.2, 1]}
          position={[4.6, 0.8, 2.4]}
          rotation={[0, -Math.PI / 2.9, 0]}
        />
        <Lightformer
          form="ring"
          intensity={1.15}
          color="#ffffff"
          scale={[4.2, 4.2, 1]}
          position={[0, 0.2, -4.6]}
        />
      </Environment>

      <EditorialContactShadow pose={pose} />

      <SmartphoneModel
        position={pose.phonePos}
        rotation={pose.phoneRot}
        visibility={pose.phoneVisibility}
        feat1SelectMix={pose.feat1SelectMix}
        screenMix12={pose.screenMix12}
        feat2RevealMix={pose.feat2RevealMix}
        screenMix23={pose.screenMix23}
        sheenPos={pose.sheenPos}
        sheenIntensity={pose.sheenIntensity}
      />
    </ThreeCanvas>
  );
};
