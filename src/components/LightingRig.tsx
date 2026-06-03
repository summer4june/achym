import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LIGHTING_STAGES } from '../cameraKeyframes';

interface LightingRigProps {
  /** 0 = full day, 1 = full night */
  nightBlend: number;
}

/**
 * Smooth cross-fades between architectural day lighting (Stages 1–3)
 * and cinematic night lighting (Stage 4).
 */
const LightingRig: React.FC<LightingRigProps> = ({ nightBlend }) => {
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const dirRef = useRef<THREE.DirectionalLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);

  // Warm point lights for night-mode interiors
  const warmLightsRef = useRef<THREE.PointLight[]>([]);

  const { day, night } = LIGHTING_STAGES;

  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

  useFrame(() => {
    const n = nightBlend;

    if (ambientRef.current) {
      ambientRef.current.intensity = lerp(day.ambientIntensity, night.ambientIntensity, n);
    }

    if (dirRef.current) {
      dirRef.current.intensity = lerp(
        day.directionalIntensity,
        night.directionalIntensity,
        n,
      );
      const dp = day.directionalPosition;
      const np = night.directionalPosition;
      dirRef.current.position.set(
        lerp(dp[0], np[0], n),
        lerp(dp[1], np[1], n),
        lerp(dp[2], np[2], n),
      );

      // Cross-fade color
      const dc = new THREE.Color(day.directionalColor);
      const nc = new THREE.Color(night.directionalColor);
      dirRef.current.color.copy(dc.lerp(nc, n));
    }

    if (hemiRef.current) {
      const skyDay = new THREE.Color(day.skyColor);
      const skyNight = new THREE.Color(night.skyColor);
      const gDay = new THREE.Color(day.groundColor);
      const gNight = new THREE.Color(night.groundColor);

      hemiRef.current.color.copy(skyDay.lerp(skyNight, n));
      hemiRef.current.groundColor.copy(gDay.lerp(gNight, n));
      hemiRef.current.intensity = lerp(0.4, 0.12, n);
    }
  });

  return (
    <>
      <ambientLight ref={ambientRef} intensity={day.ambientIntensity} />

      <directionalLight
        ref={dirRef}
        position={day.directionalPosition}
        intensity={day.directionalIntensity}
        color={day.directionalColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={200}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
      />

      <hemisphereLight
        ref={hemiRef}
        args={[day.skyColor, day.groundColor, 0.4]}
      />

      {/* Warm interior accent lights — visible in night mode */}
      <pointLight
        position={[4, 12, 2]}
        intensity={nightBlend * 1.2}
        color="#ff8c42"
        distance={30}
        decay={2}
      />
      <pointLight
        position={[-3, 8, -2]}
        intensity={nightBlend * 0.8}
        color="#ffe08a"
        distance={25}
        decay={2}
      />

      {/* Cool moonlight fill */}
      <pointLight
        position={[-20, 60, -30]}
        intensity={nightBlend * 0.6}
        color="#a8c4ff"
        distance={150}
        decay={1}
      />
    </>
  );
};

export default LightingRig;
