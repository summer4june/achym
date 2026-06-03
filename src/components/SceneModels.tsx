import React, { useRef, useMemo, useEffect } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// ─── helpers ─────────────────────────────────────────────────────────────────

/** Compute an axis-aligned bounding box for an entire scene graph */
function getSceneBBox(scene: THREE.Object3D) {
  const box = new THREE.Box3();
  box.setFromObject(scene);
  return box;
}

// ─── Floor Plan Model — floor.glb (Stage 1) ──────────────────────────────────
interface FloorModelProps {
  url: string;
  visible: boolean;
  opacity: number;
}

export const FloorModel: React.FC<FloorModelProps> = ({ url, visible, opacity }) => {
  const { scene } = useGLTF(url);
  const groupRef = useRef<THREE.Group>(null);

  const { cloned, center } = useMemo(() => {
    const c = scene.clone(true);

    // Compute bbox and center so the model sits at origin
    // MUST update world matrices before calculating bbox on a cloned hierarchy
    c.updateMatrixWorld(true);
    const box = getSceneBBox(c);
    const ctr = new THREE.Vector3();
    box.getCenter(ctr);
    c.position.sub(ctr);

    // Make all materials transparent-ready
    c.traverse((child) => {
      if (!(child as THREE.Mesh).isMesh) return;
      const mesh = child as THREE.Mesh;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const newMats = mats.map((m) => {
        const mat = m.clone();
        mat.transparent = true;
        mat.opacity = 1;
        return mat;
      });
      mesh.material = Array.isArray(mesh.material) ? newMats : newMats[0];
    });

    return { cloned: c, center: ctr };
  }, [scene]);

  // Update opacity each frame
  useFrame(() => {
    cloned.traverse((child) => {
      if (!(child as THREE.Mesh).isMesh) return;
      const mats = Array.isArray((child as THREE.Mesh).material)
        ? (child as THREE.Mesh).material as THREE.MeshStandardMaterial[]
        : [(child as THREE.Mesh).material as THREE.MeshStandardMaterial];
      mats.forEach((m) => { m.opacity = opacity; });
    });
  });

  return (
    <group ref={groupRef} visible={visible}>
      {/* Lay the floor plan flat on XZ plane — floor.glb is an interior scene */}
      <primitive object={cloned} />
      {/* Subtle grid underneath for top-down architectural feel */}
      {visible && (
        <gridHelper
          args={[60, 30, '#1e3a5f', '#0f2540']}
          position={[0, -0.5, 0]}
        />
      )}
    </group>
  );
};

// ─── Building Model — building.glb focused (Stages 2–3) ──────────────────────
/**
 * building.glb contains ONE merged city mesh (all buildings baked together).
 * For the focused tower view (Stages 2–3) we render it normally — the camera
 * keyframes zoom in tight to one region, giving the impression of a single tower.
 * Night emissive simulates lit windows.
 */
interface BuildingModelProps {
  url: string;
  visible: boolean;
  opacity: number;
  selectedFloor: number;
  nightBlend: number;
  scale?: number;
}

export const BuildingModel: React.FC<BuildingModelProps> = ({
  url,
  visible,
  opacity,
  selectedFloor,
  nightBlend,
  scale = 1,
}) => {
  const { scene } = useGLTF(url);
  const groupRef = useRef<THREE.Group>(null);

  const cloned = useMemo(() => {
    const c = scene.clone(true);

    // Center the entire city mesh at origin
    c.updateMatrixWorld(true);
    const box = getSceneBBox(c);
    const ctr = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(ctr);
    box.getSize(size);
    c.position.sub(ctr);

    // Make transparent + add window emissive
    c.traverse((child) => {
      if (!(child as THREE.Mesh).isMesh) return;
      const mesh = child as THREE.Mesh;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const newMats = mats.map((m) => {
        const mat = (m as THREE.MeshStandardMaterial).clone();
        mat.transparent = true;
        mat.opacity = 1;
        mat.roughness = 0.25;
        mat.metalness = 0.45;
        return mat;
      });
      mesh.material = Array.isArray(mesh.material) ? newMats : newMats[0];
    });

    return c;
  }, [scene]);

  useFrame(() => {
    cloned.traverse((child) => {
      if (!(child as THREE.Mesh).isMesh) return;
      const mats = Array.isArray((child as THREE.Mesh).material)
        ? (child as THREE.Mesh).material as THREE.MeshStandardMaterial[]
        : [(child as THREE.Mesh).material as THREE.MeshStandardMaterial];
      mats.forEach((m) => {
        m.opacity = opacity;
        // Warm window glow grows with night blend
        const glow = nightBlend * 0.12;
        m.emissive.setRGB(glow * 1.1, glow * 0.7, glow * 0.2);
        m.emissiveIntensity = nightBlend * 0.8;
      });
    });
  });

  return (
    <group ref={groupRef} visible={visible} scale={scale}>
      <primitive object={cloned} />
    </group>
  );
};

// ─── City Model — building.glb full scene (Stage 4) ──────────────────────────
/**
 * Exact same mesh as BuildingModel but rendered again with:
 * - Full camera pull-back (handled by cameraKeyframes Stage 4 position)
 * - Stronger night emissives (city lights)
 * - Extra point lights scattered around
 */
interface CityModelProps {
  url: string;
  opacity: number;
  nightBlend: number;
}

export const CityModel: React.FC<CityModelProps> = ({ url, opacity, nightBlend }) => {
  const { scene } = useGLTF(url);
  const groupRef = useRef<THREE.Group>(null);

  const cloned = useMemo(() => {
    const c = scene.clone(true);

    c.updateMatrixWorld(true);
    const box = getSceneBBox(c);
    const ctr = new THREE.Vector3();
    box.getCenter(ctr);
    c.position.sub(ctr);

    c.traverse((child) => {
      if (!(child as THREE.Mesh).isMesh) return;
      const mesh = child as THREE.Mesh;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const newMats = mats.map((m) => {
        const mat = (m as THREE.MeshStandardMaterial).clone();
        mat.transparent = true;
        mat.opacity = 0;
        // City at night: darker base, emissive windows
        mat.roughness = 0.5;
        mat.metalness = 0.3;
        return mat;
      });
      mesh.material = Array.isArray(mesh.material) ? newMats : newMats[0];
    });

    return c;
  }, [scene]);

  useFrame(({ clock }) => {
    // Subtle window flicker
    const flicker = 1 + Math.sin(clock.elapsedTime * 0.7) * 0.05;

    cloned.traverse((child) => {
      if (!(child as THREE.Mesh).isMesh) return;
      const mats = Array.isArray((child as THREE.Mesh).material)
        ? (child as THREE.Mesh).material as THREE.MeshStandardMaterial[]
        : [(child as THREE.Mesh).material as THREE.MeshStandardMaterial];
      mats.forEach((m) => {
        m.opacity = opacity;
        // City-lights: warm orange-yellow glow
        const intensity = nightBlend * flicker;
        m.emissive.setRGB(intensity * 0.9, intensity * 0.55, intensity * 0.1);
        m.emissiveIntensity = nightBlend * 1.2;
      });
    });
  });

  return (
    <group ref={groupRef}>
      <primitive object={cloned} />
    </group>
  );
};

// ─── Animated Ring around tower (Stage 4) ────────────────────────────────────
export const TowerRing: React.FC<{ visible: boolean; opacity: number }> = ({ visible, opacity }) => {
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!ringRef.current) return;
    ringRef.current.rotation.y = clock.elapsedTime * 0.4;
    const mat = ringRef.current.material as THREE.MeshBasicMaterial;
    mat.opacity = opacity * (0.5 + Math.sin(clock.elapsedTime * 2) * 0.5);
  });

  if (!visible) return null;

  return (
    <mesh ref={ringRef} position={[0, 0, 0]}>
      <torusGeometry args={[8, 0.12, 16, 100]} />
      <meshBasicMaterial color="#38bdf8" transparent opacity={0} />
    </mesh>
  );
};

// ─── Procedural fallbacks (used when no GLBs are available) ──────────────────

export const ProceduralFloorPlan: React.FC<{ visible: boolean; opacity: number }> = ({
  visible,
  opacity,
}) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!groupRef.current) return;
    groupRef.current.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
        m.opacity = opacity;
      }
    });
  });

  const rooms = [
    { pos: [0, 0, 0] as [number,number,number],   size: [4, 0.05, 5] as [number,number,number],   color: '#e2e8f0' },
    { pos: [4.5, 0, 1] as [number,number,number],  size: [3, 0.05, 3] as [number,number,number],   color: '#cbd5e1' },
    { pos: [-3, 0, 2] as [number,number,number],   size: [2.5, 0.05, 2.5] as [number,number,number], color: '#e2e8f0' },
    { pos: [2, 0, -3] as [number,number,number],   size: [2, 0.05, 2] as [number,number,number],   color: '#dbeafe' },
    { pos: [-1, 0, -4] as [number,number,number],  size: [3, 0.05, 1.5] as [number,number,number], color: '#ede9fe' },
  ];

  return (
    <group ref={groupRef} visible={visible}>
      {rooms.map((room, i) => (
        <mesh key={i} position={room.pos}>
          <boxGeometry args={room.size} />
          <meshStandardMaterial transparent opacity={opacity} color={room.color} roughness={0.6} />
        </mesh>
      ))}
      <gridHelper args={[20, 20, '#94a3b8', '#334155']} position={[0, -0.05, 0]} />
    </group>
  );
};

export const ProceduralBuilding: React.FC<{
  visible: boolean;
  opacity: number;
  selectedFloor: number;
  nightBlend: number;
}> = ({ visible, opacity, selectedFloor, nightBlend }) => {
  const groupRef = useRef<THREE.Group>(null);

  const floorGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.lineTo(8, 0); shape.lineTo(4, 7); shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.7, bevelEnabled: false });
    geo.center();
    return geo;
  }, []);

  useFrame(() => {
    if (!groupRef.current) return;
    groupRef.current.children.forEach((child, i) => {
      const mesh = child as THREE.Mesh;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.opacity = opacity;
      const floorNum = i + 1;
      if (floorNum === selectedFloor) {
        mat.emissive.setHex(0x00aaff);
        mat.emissiveIntensity = 1.2 + Math.sin(Date.now() * 0.004) * 0.4;
      } else {
        const g = nightBlend * 0.06;
        mat.emissive.setRGB(g * 0.8, g * 0.6, g * 0.2);
        mat.emissiveIntensity = nightBlend * 0.4;
      }
    });
  });

  return (
    <group ref={groupRef} visible={visible}>
      {Array.from({ length: 20 }, (_, i) => (
        <mesh key={i} geometry={floorGeo} position={[0, i * 0.85 - 8.5, 0]}>
          <meshStandardMaterial
            transparent opacity={opacity}
            color={i % 4 === 0 ? '#b0c8e0' : '#d8e8f0'}
            roughness={0.15} metalness={0.4}
          />
        </mesh>
      ))}
    </group>
  );
};

export const ProceduralCity: React.FC<{ opacity: number }> = ({ opacity }) => {
  const groupRef = useRef<THREE.Group>(null);

  const buildings = useMemo(() => {
    const rng = (a: number, b: number) => a + Math.random() * (b - a);
    return Array.from({ length: 60 }, (_, i) => ({
      x: ((i % 10) / 9) * 160 - 80 + rng(-4, 4),
      z: (Math.floor(i / 10) / 5) * 160 - 80 + rng(-4, 4),
      h: rng(5, 35),
      w: rng(3, 7),
    })).filter(b => Math.abs(b.x) > 18 || Math.abs(b.z) > 18);
  }, []);

  useFrame(() => {
    if (!groupRef.current) return;
    groupRef.current.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
        m.opacity = opacity;
      }
    });
  });

  return (
    <group ref={groupRef}>
      {buildings.map((b, i) => (
        <mesh key={i} position={[b.x, b.h / 2 - 1, b.z]}>
          <boxGeometry args={[b.w, b.h, b.w]} />
          <meshStandardMaterial
            transparent opacity={opacity}
            color="#1e293b" emissive="#fbbf24"
            emissiveIntensity={0.03 + Math.random() * 0.05}
            roughness={0.5} metalness={0.3}
          />
        </mesh>
      ))}
    </group>
  );
};
