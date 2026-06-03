import React, {
  Suspense,
  useRef,
  useState,
  useEffect,
  useCallback,
} from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useProgress, useGLTF } from '@react-three/drei';
import { EffectComposer, Bloom, DepthOfField } from '@react-three/postprocessing';
import { useControls, Leva } from 'leva';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { PP_CONFIG } from '../cameraKeyframes';
import { remap } from '../utils';
import { type HeroScrollProps } from '../types';

import CameraRig, { type CameraRigHandle } from './CameraRig';
import LightingRig from './LightingRig';
import {
  FloorModel,
  BuildingModel,
  CityModel,
  TowerRing,
  ProceduralFloorPlan,
  ProceduralBuilding,
  ProceduralCity,
} from './SceneModels';
import LoadingScreen from './LoadingScreen';
import NavOverlay from './NavOverlay';
import FloorPanel from './FloorPanel';
import HeroText from './HeroText.tsx';

import './HeroScroll.css';

gsap.registerPlugin(ScrollTrigger);

// ─── Inner loader progress hook ──────────────────────────────────────────────
function Preloader({
  floorUrl,
  buildingUrl,
  cityUrl,
}: {
  floorUrl: string;
  buildingUrl: string;
  cityUrl: string;
}) {
  // Deduplicate: building + city may be the same file
  useGLTF.preload(floorUrl);
  useGLTF.preload(buildingUrl);
  if (cityUrl !== buildingUrl) useGLTF.preload(cityUrl);
  return null;
}

// ─── Progress bridge (drei → loading screen) ─────────────────────────────────
function ProgressBridge({ onProgress }: { onProgress: (p: number) => void }) {
  const { progress } = useProgress();
  useEffect(() => {
    onProgress(progress / 100);
  }, [progress, onProgress]);
  return null;
}

// ─── The actual 3D scene content ─────────────────────────────────────────────
interface SceneProps {
  floorGlbUrl: string;
  buildingGlbUrl: string;
  cityGlbUrl: string;
  scrollProgress: React.MutableRefObject<number>;
  stage: number;
  selectedFloor: number;
  mouseX: React.MutableRefObject<number>;
  mouseY: React.MutableRefObject<number>;
  rigRef: React.MutableRefObject<CameraRigHandle | null>;
  useFallback: boolean;
  nightBlend: number;
  onProgress: (p: number) => void;
}

const Scene: React.FC<SceneProps> = ({
  floorGlbUrl,
  buildingGlbUrl,
  cityGlbUrl,
  scrollProgress,
  stage,
  selectedFloor,
  mouseX,
  mouseY,
  rigRef,
  useFallback,
  nightBlend: nightBlendProp,
  onProgress,
}) => {
  // Leva controls for dev tuning — always call (React hook rules)
  const levaControls = useControls('Post-processing', {
    bloomStrength: { value: PP_CONFIG.bloomStrength, min: 0, max: 2, step: 0.01 },
    bloomRadius: { value: PP_CONFIG.bloomRadius, min: 0, max: 1, step: 0.01 },
    bloomThreshold: { value: PP_CONFIG.bloomThreshold, min: 0, max: 1, step: 0.01 },
    dofFocus: { value: PP_CONFIG.dofFocusDistance, min: 0, max: 0.1, step: 0.001 },
    dofAperture: { value: PP_CONFIG.dofFocalLength, min: 0.01, max: 0.2, step: 0.005 },
  });

  const bloomStrength = levaControls.bloomStrength;
  const bloomRadius = levaControls.bloomRadius;
  const bloomThreshold = levaControls.bloomThreshold;
  const dofFocus = levaControls.dofFocus;
  const dofAperture = levaControls.dofAperture;

  // Derive visibility/opacity from scroll progress ref.
  // Visibility switches are driven by stage state changes from ScrollTrigger.
  // Per-frame opacity lerp happens inside each model's own useFrame.
  const p = scrollProgress.current;

  // Floor plan: visible in Stage 0-1, fades out during 0→1
  const floorOpacity = remap(p, 0.15, 0.22, 1, 0);
  const floorVisible = p < 0.24;

  // Building (focused tower): fades in during Stage 1→2, out in Stage 4
  let buildingOpacity = 1;
  if (p < 0.28) {
    buildingOpacity = remap(p, 0.18, 0.28, 0, 1);
  } else if (p > 0.75) {
    buildingOpacity = remap(p, 0.75, 0.82, 1, 0); // crossfade to city
  }
  const buildingVisible = p > 0.17 && p < 0.85;

  // City (Stage 4 only): fades in rapidly right at the end
  const cityOpacity = remap(p, 0.75, 0.82, 0, 1);
  const cityVisible = p > 0.74;

  // Night blend: ramps up through Stage 4
  const nightBlend = nightBlendProp;

  // DOF active in Stage 4
  const dofActive = p > 0.72;

  // Orbit controls: active in Stage 3 only
  const orbitActive = stage === 2;

  return (
    <>
      <ProgressBridge onProgress={onProgress} />

      {/* Camera */}
      <CameraRig ref={rigRef} mouseX={mouseX} mouseY={mouseY} stage={stage} />

      {/* Lighting */}
      <LightingRig nightBlend={Math.max(0, nightBlend)} />

      {/* ── Models ── */}
      {useFallback ? (
        <>
          <ProceduralFloorPlan visible={floorVisible} opacity={Math.max(0, floorOpacity)} />
          <ProceduralBuilding
            visible={buildingVisible}
            opacity={Math.max(0, buildingOpacity)}
            selectedFloor={selectedFloor}
            nightBlend={Math.max(0, nightBlend)}
          />
          {cityVisible && <ProceduralCity opacity={Math.max(0, cityOpacity)} />}
        </>
      ) : (
        <>
          <Suspense fallback={null}>
            <FloorModel
              url={floorGlbUrl}
              visible={floorVisible}
              opacity={Math.max(0, floorOpacity)}
            />
          </Suspense>
          {/* Focused tower: building.glb zoomed in tight via camera keyframes */}
          <Suspense fallback={null}>
            <BuildingModel
              url={buildingGlbUrl}
              visible={buildingVisible}
              opacity={Math.max(0, buildingOpacity)}
              selectedFloor={selectedFloor}
              nightBlend={Math.max(0, nightBlend)}
              scale={0.173}
            />
          </Suspense>
          {/* City wide view: same building.glb, camera pulled far back */}
          {cityVisible && (
            <Suspense fallback={null}>
              <CityModel
                url={cityGlbUrl}
                opacity={Math.max(0, cityOpacity)}
                nightBlend={Math.max(0, nightBlend)}
              />
            </Suspense>
          )}
        </>
      )}

      {/* Animated tower ring — at building mid-height ~8 units */}
      <TowerRing visible={p > 0.72} opacity={Math.max(0, remap(p, 0.75, 0.85, 0, 1))} />

      {/* Limited orbit in Stage 3 — target at building mid-height */}
      {orbitActive && (
        <OrbitControls
          enableZoom={false}
          enablePan={false}
          minAzimuthAngle={-Math.PI / 4}
          maxAzimuthAngle={Math.PI / 4}
          minPolarAngle={Math.PI / 6}
          maxPolarAngle={Math.PI / 1.7} // Allow low heroic angles
          dampingFactor={0.08}
          enableDamping
          target={[0, 9, 0]}
        />
      )}

      {/* Post-processing */}
      <EffectComposer>
        <Bloom
          luminanceThreshold={bloomThreshold}
          luminanceSmoothing={0.9}
          intensity={buildingVisible ? bloomStrength : 0}
          radius={bloomRadius}
        />
        {dofActive && (
          <DepthOfField
            focusDistance={dofFocus}
            focalLength={dofAperture}
            bokehScale={PP_CONFIG.dofBokehScale}
          />
        )}
      </EffectComposer>
    </>
  );
};

// ─── Main HeroScroll Component ────────────────────────────────────────────────
const HeroScroll: React.FC<HeroScrollProps> = ({
  floorGlbUrl,
  buildingGlbUrl,
  cityGlbUrl,
}) => {
  const [loadProgress, setLoadProgress] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [stage, setStage] = useState(0);
  const [selectedFloor, setSelectedFloor] = useState(5);
  const [panelOpen, setPanelOpen] = useState(false);

  const scrollProgress = useRef(0);
  const mouseX = useRef(0);
  const mouseY = useRef(0);
  const rigRef = useRef<CameraRigHandle | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Detect if we have valid GLB URLs to load
  // Falls back to procedural geometry if paths are placeholder or missing
  const useFallback =
    !floorGlbUrl ||
    floorGlbUrl.startsWith('PLACEHOLDER') ||
    floorGlbUrl.endsWith('.placeholder') ||
    floorGlbUrl.endsWith('.example');

  // ── GSAP ScrollTrigger setup ─────────────────────────────────────────────
  useEffect(() => {
    if (!loaded) return;

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: scrollContainerRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 3, // Increased from 1.5 for much slower/subtler scroll inertia
        onUpdate: (self) => {
          const p = self.progress;
          scrollProgress.current = p;

          // Drive camera rig
          rigRef.current?.setScrollProgress(p);

          // Determine stage
          if (p < 0.2) setStage(0);
          else if (p < 0.45) setStage(1);
          else if (p < 0.75) setStage(2);
          else setStage(3);

          // Night blend for city lights (Stage 4)
          const nb = Math.max(0, Math.min(1, (p - 0.72) / 0.16));
          setNightBlend(nb);
        },
      },
    });

    return () => {
      tl.kill();
      ScrollTrigger.getAll().forEach((t) => t.kill());
    };
  }, [loaded]);

  // ── Mouse parallax ───────────────────────────────────────────────────────
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouseX.current = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY.current = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // ── Building click (Stage 3) ──────────────────────────────────────────────
  const handleBuildingClick = useCallback(() => {
    if (stage === 2) setPanelOpen(true);
  }, [stage]);

  // ── Loading simulation for fallback mode ────────────────────────────────
  useEffect(() => {
    if (!useFallback) return;
    let p = 0;
    const interval = setInterval(() => {
      p += 0.025 + Math.random() * 0.03;
      setLoadProgress(Math.min(p, 1));
      if (p >= 1) clearInterval(interval);
    }, 80);
    return () => clearInterval(interval);
  }, [useFallback]);

  // ── Track nightBlend as state so Scene can receive it ────────────────────
  const [nightBlend, setNightBlend] = useState(0);

  const handleLoadComplete = useCallback(() => {
    setLoaded(true);
  }, []);

  const isDev = import.meta.env.DEV;

  return (
    <div className="hero-scroll-root" ref={scrollContainerRef}>
      {/* Leva panel (dev only) */}
      {isDev && <Leva collapsed />}

      {/* Loading screen */}
      {!loaded && (
        <LoadingScreen progress={loadProgress} onComplete={handleLoadComplete} />
      )}

      {/* Fixed canvas — full viewport */}
      <div className="hero-canvas-wrapper" aria-hidden="true">
        <Canvas
          camera={{ position: [0, 25, 0.001], fov: 50, near: 0.05, far: 600 }}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance',
          }}
          shadows
          dpr={[1, 2]}
        >
          {/* Preload all GLBs in parallel */}
          {!useFallback && (
            <Preloader
              floorUrl={floorGlbUrl}
              buildingUrl={buildingGlbUrl}
              cityUrl={cityGlbUrl}
            />
          )}

          {/* Background/fog: dark blue-black. Fog range matches scene: building
              sits within ±18 units, Stage 4 camera at Z=75, city fully revealed. */}
          <color attach="background" args={['#030e1a']} />
          <fog attach="fog" args={['#030e1a', 60, 180]} />

          <Suspense fallback={null}>
            <Scene
              floorGlbUrl={floorGlbUrl}
              buildingGlbUrl={buildingGlbUrl}
              cityGlbUrl={cityGlbUrl}
              scrollProgress={scrollProgress}
              stage={stage}
              selectedFloor={selectedFloor}
              mouseX={mouseX}
              mouseY={mouseY}
              rigRef={rigRef}
              useFallback={useFallback}
              nightBlend={nightBlend}
              onProgress={setLoadProgress}
            />
          </Suspense>
        </Canvas>
      </div>

      {/* Click overlay for stage 3 building interaction */}
      {stage === 2 && (
        <button
          className="hero-click-overlay"
          onClick={handleBuildingClick}
          aria-label="Click to open floor selector"
        >
          <div className="hero-click-hint">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <circle cx="10" cy="10" r="8" stroke="#38bdf8" strokeWidth="1.5"/>
              <path d="M10 6v4l3 2" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            Click to explore floors
          </div>
        </button>
      )}

      {/* Hero text — Stage 1 only */}
      <HeroText visible={stage === 0} />

      {/* Nav */}
      <NavOverlay visible={loaded} stage={stage} />

      {/* Floor panel */}
      <FloorPanel
        open={panelOpen}
        selectedFloor={selectedFloor}
        onFloorSelect={setSelectedFloor}
        onClose={() => setPanelOpen(false)}
      />

      {/* Scroll spacer — 500vh gives room for all 4 stages */}
      <div className="hero-scroll-spacer" aria-hidden="true" />

      {/* Details section below the hero */}
      <section
        id="details-section"
        className="details-section"
        aria-label="Floor details"
      >
        <div className="details-inner">
          <p className="details-overline">Selected Floor</p>
          <h2 className="details-title">
            {selectedFloor === 1
              ? 'Ground Floor'
              : selectedFloor === 20
              ? 'Sky Deck'
              : `Level ${selectedFloor}`}
          </h2>
          <p className="details-body">
            Experience architectural excellence at Level {selectedFloor}. Each floor
            features a distinctive triangular footprint with panoramic city views,
            floor-to-ceiling glazing, and bespoke interior finishes.
          </p>
          <div className="details-stats">
            <div className="details-stat">
              <span className="details-stat__value">3,800</span>
              <span className="details-stat__label">sq ft</span>
            </div>
            <div className="details-stat">
              <span className="details-stat__value">360°</span>
              <span className="details-stat__label">Views</span>
            </div>
            <div className="details-stat">
              <span className="details-stat__value">A+</span>
              <span className="details-stat__label">Energy Rating</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HeroScroll;
