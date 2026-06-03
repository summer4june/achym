import React from 'react';
import HeroScroll from './components/HeroScroll';

/**
 * Real GLBs wired up:
 *  - floor.glb  → interior floor plan (Stage 1)
 *  - building.glb → city buildings mesh (Stage 2–4)
 *    · Stage 2–3: camera zooms into one building cluster (focused view)
 *    · Stage 4: camera pulls back to reveal full city context
 *
 * The same building.glb is passed as both buildingGlbUrl and cityGlbUrl.
 * HeroScroll handles the dual-use automatically.
 */
const App: React.FC = () => {
  return (
    <HeroScroll
      floorGlbUrl="/models/floor.glb"
      buildingGlbUrl="/models/building-middle.glb"
      cityGlbUrl="/models/building.glb"
    />
  );
};

export default App;
