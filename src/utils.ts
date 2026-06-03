import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

/**
 * Lerp a scalar value by a factor each frame.
 * Returns a ref containing the current lerped value.
 */
export function useSmoothValue(target: number, factor = 0.1) {
  const ref = useRef(target);
  useFrame(() => {
    ref.current += (target - ref.current) * factor;
  });
  return ref;
}

/**
 * Remap a value from [inMin, inMax] → [outMin, outMax], clamped.
 */
export function remap(
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number,
): number {
  const t = Math.max(0, Math.min(1, (value - inMin) / (inMax - inMin)));
  return outMin + t * (outMax - outMin);
}

/**
 * Smooth-step easing — for a nicer feel on keyframe interpolation.
 */
export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Lerp between two vec3 tuples.
 */
export function lerpVec3(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
