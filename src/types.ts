export type ScrollStage = 0 | 1 | 2 | 3;

export interface HeroScrollProps {
  floorGlbUrl: string;
  buildingGlbUrl: string;
  cityGlbUrl: string;
}

export interface FloorInfo {
  id: number;
  label: string;
  area: string;
  description: string;
}

export const FLOOR_DATA: FloorInfo[] = [
  { id: 1, label: 'Ground Floor', area: '4,200 sq ft', description: 'Grand lobby, concierge, retail.' },
  { id: 5, label: 'Level 5', area: '3,800 sq ft', description: 'Executive offices, sky terrace.' },
  { id: 10, label: 'Level 10', area: '3,800 sq ft', description: 'Residences, corner panoramas.' },
  { id: 15, label: 'Level 15', area: '3,600 sq ft', description: 'Penthouse suites, rooftop garden.' },
  { id: 20, label: 'Sky Deck', area: '2,100 sq ft', description: 'Observation platform, infinity pool.' },
];
