import React, { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CAMERA_KEYFRAMES, SCROLL_BREAKPOINTS, type CameraKeyframe } from '../cameraKeyframes';
import { lerpVec3, smoothstep } from '../utils';

// Expose a method to drive the camera from scroll progress
export interface CameraRigHandle {
  setScrollProgress: (p: number) => void;
}

interface CameraRigProps {
  mouseX: React.MutableRefObject<number>;
  mouseY: React.MutableRefObject<number>;
  stage: number;
}

/**
 * Drives the Three.js camera based on scroll progress.
 * Interpolates between CAMERA_KEYFRAMES using the SCROLL_BREAKPOINTS.
 * Applies mouse parallax tilt in Stage 2.
 */
const CameraRig = forwardRef<CameraRigHandle, CameraRigProps>(
  ({ mouseX, mouseY, stage }, ref) => {
    const { camera, gl } = useThree();
    const progressRef = useRef(0);
    const currentFovRef = useRef(50);
    const lookAtTarget = useRef(new THREE.Vector3(0, 0, 0));
    const currentPos = useRef(new THREE.Vector3(0, 80, 0.001));

    useImperativeHandle(ref, () => ({
      setScrollProgress: (p: number) => {
        progressRef.current = p;
      },
    }));

    // Helper: find which two keyframes to interpolate
    function getKeyframePair(progress: number): {
      from: CameraKeyframe;
      to: CameraKeyframe;
      t: number;
    } {
      const breaks = SCROLL_BREAKPOINTS;
      const frames = CAMERA_KEYFRAMES;

      // Clamp progress
      const p = Math.max(0, Math.min(1, progress));

      // Find the segment
      let fromIdx = 0;
      for (let i = 0; i < breaks.length - 1; i++) {
        if (p >= breaks[i] && p <= breaks[i + 1]) {
          fromIdx = i;
          break;
        }
        if (p > breaks[breaks.length - 1]) fromIdx = breaks.length - 2;
      }

      const toIdx = Math.min(fromIdx + 1, frames.length - 1);
      const segStart = breaks[fromIdx];
      const segEnd = breaks[Math.min(toIdx, breaks.length - 1)];

      const rawT = segEnd > segStart ? (p - segStart) / (segEnd - segStart) : 1;
      const t = smoothstep(0, 1, Math.max(0, Math.min(1, rawT)));

      return { from: frames[fromIdx], to: frames[toIdx], t };
    }

    useFrame(({ clock }) => {
      const { from, to, t } = getKeyframePair(progressRef.current);

      // Interpolate positions
      const targetPos = lerpVec3(from.position, to.position, t);
      const targetLookAt = lerpVec3(from.target, to.target, t);

      // Mouse parallax tilt (only in Stage 2)
      const parallaxStrength = stage === 1 ? 1 : 0;
      const tiltX = mouseX.current * 5 * parallaxStrength;
      const tiltY = mouseY.current * 3 * parallaxStrength;

      // Smooth lerp camera position
      const lerpFactor = 0.03;
      currentPos.current.x += (targetPos[0] + tiltX - currentPos.current.x) * lerpFactor;
      currentPos.current.y += (targetPos[1] + tiltY - currentPos.current.y) * lerpFactor;
      currentPos.current.z += (targetPos[2] - currentPos.current.z) * lerpFactor;

      // Smooth lerp look-at target
      lookAtTarget.current.x += (targetLookAt[0] - lookAtTarget.current.x) * lerpFactor;
      lookAtTarget.current.y += (targetLookAt[1] - lookAtTarget.current.y) * lerpFactor;
      lookAtTarget.current.z += (targetLookAt[2] - lookAtTarget.current.z) * lerpFactor;

      camera.position.copy(currentPos.current);
      camera.lookAt(lookAtTarget.current);

      // FOV interpolation
      if (camera instanceof THREE.PerspectiveCamera) {
        const targetFov = from.fov + (to.fov - from.fov) * t;
        currentFovRef.current += (targetFov - currentFovRef.current) * lerpFactor;
        camera.fov = currentFovRef.current;
        camera.updateProjectionMatrix();
      }
    });

    return null;
  },
);

CameraRig.displayName = 'CameraRig';
export default CameraRig;
