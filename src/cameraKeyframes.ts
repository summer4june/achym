/**
 * cameraKeyframes.ts
 * ─────────────────────────────────────────────────────────────────
 * All camera positions / targets / FOV across the 4 scroll stages.
 * Tuned to actual GLB bounding boxes:
 *
 *  floor.glb    → centered, extents ±7 X, ±7 Z, height 0–2.3
 *  building.glb → centered, extents ±17.6 X, ±7.4 Z, height 0–15.6
 *                 (same mesh used for both tower focus + full city)
 * ─────────────────────────────────────────────────────────────────
 */

export interface CameraKeyframe {
  /** World-space camera position */
  position: [number, number, number];
  /** Look-at target */
  target: [number, number, number];
  /** Perspective FOV in degrees (ignored when orthographic) */
  fov: number;
  /** Use orthographic projection for this stage? */
  orthographic?: boolean;
  /** Orthographic zoom (only relevant when orthographic=true) */
  orthoZoom?: number;
}

/**
 * One keyframe per scroll stage.
 * The HeroScroll component interpolates between adjacent keyframes
 * according to scroll progress mapped through GSAP ScrollTrigger.
 */
export const CAMERA_KEYFRAMES: CameraKeyframe[] = [
  // ── Stage 1: 0–20% ──────────────────────────────────────────────
  // Top-down — floor.glb is ~14×14 units.
  // Camera brought down to Y=16 with narrower FOV to fill the screen
  // entirely with the floor plan layout.
  {
    position: [0, 8, 0.001],
    target: [0, 0, 0],
    fov: 35,
    orthographic: true,
  },

  // ── Stage 2: 20–45% ─────────────────────────────────────────────
  // Switch to building.glb. Dramatic low-angle shot from the ground up,
  // focusing intensely on the central tower rather than the whole city.
  {
    position: [3, 1.5, 12],
    target: [0, 7, 0],
    fov: 45, // tight FOV isolates the building
    orthographic: false,
  },

  // ── Stage 3: 45–75% ─────────────────────────────────────────────
  // Pull back and rise slightly for an architectural mid-level view.
  // Still maintaining a heroic angle, avoiding the "top down" feel.
  {
    position: [12, 6, 22],
    target: [0, 9, 0],
    fov: 50,
    orthographic: false,
  },

  // ── Stage 4: 75–100% ────────────────────────────────────────────
  // Wide pullback: full city mesh is ±17.6 X, ±7.4 Z.
  // Camera rises high + steps far back to frame the whole context.
  {
    position: [0, 45, 75],
    target: [0, 6, 0],
    fov: 62, // wider FOV to fit the whole ±17 scene
    orthographic: false,
  },
];

/**
 * Scroll percentage breakpoints that correspond to each keyframe.
 * Must have the same length as CAMERA_KEYFRAMES.
 */
export const SCROLL_BREAKPOINTS = [0, 0.2, 0.45, 0.75];

/**
 * Lighting config per stage — used by the LightingRig component.
 */
export const LIGHTING_STAGES = {
  /** Stage 1 & 2 — architectural whites */
  day: {
    ambientIntensity: 0.6,
    directionalIntensity: 1.4,
    directionalPosition: [10, 20, 8] as [number, number, number],
    directionalColor: '#fff5e8',
    skyColor: '#c8d8f0',
    groundColor: '#8a9aaa',
  },
  /** Stage 4 — night mode */
  night: {
    ambientIntensity: 0.06,
    directionalIntensity: 0.3,
    directionalPosition: [-8, 30, -6] as [number, number, number],
    directionalColor: '#a0b8f0', // cool moonlight
    skyColor: '#060c1f',
    groundColor: '#0f1a30',
  },
} as const;

/**
 * Post-processing configuration per stage.
 */
export const PP_CONFIG = {
  bloomThreshold: 0.8,
  bloomStrength: 0.22,
  bloomRadius: 0.45,
  /** DOF only kicks in at Stage 4 */
  dofFocusDistance: 0.006,
  dofFocalLength: 0.03,
  dofBokehScale: 2.2,
} as const;
