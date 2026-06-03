import React, { useEffect, useRef } from 'react';
import { FLOOR_DATA, type FloorInfo } from '../types';
import './FloorPanel.css';

interface FloorPanelProps {
  open: boolean;
  selectedFloor: number;
  onFloorSelect: (floorId: number) => void;
  onClose: () => void;
  detailsRef?: React.RefObject<HTMLElement>;
}

const FloorPanel: React.FC<FloorPanelProps> = ({
  open,
  selectedFloor,
  onFloorSelect,
  onClose,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);

  // Trap focus when open
  useEffect(() => {
    if (open && panelRef.current) {
      panelRef.current.focus();
    }
  }, [open]);

  const handleFloorClick = (floor: FloorInfo) => {
    onFloorSelect(floor.id);
    // scroll to details section
    const el = document.getElementById('details-section');
    if (el) {
      setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 300);
    }
  };

  return (
    <div
      ref={panelRef}
      className={`floor-panel ${open ? 'floor-panel--open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Floor Selector"
      tabIndex={-1}
    >
      <div className="floor-panel__header">
        <div>
          <p className="floor-panel__overline">Explore The Tower</p>
          <h2 className="floor-panel__title">Floor Selector</h2>
        </div>
        <button className="floor-panel__close" onClick={onClose} aria-label="Close floor panel">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path d="M1 1l16 16M17 1L1 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </button>
      </div>

      <p className="floor-panel__subtitle">
        Click a floor to highlight it on the model and view details below.
      </p>

      <ul className="floor-panel__list" role="list">
        {FLOOR_DATA.map((floor) => (
          <li key={floor.id}>
            <button
              className={`floor-item ${selectedFloor === floor.id ? 'floor-item--active' : ''}`}
              onClick={() => handleFloorClick(floor)}
              aria-pressed={selectedFloor === floor.id}
              id={`floor-btn-${floor.id}`}
            >
              <div className="floor-item__indicator" aria-hidden="true" />
              <div className="floor-item__info">
                <span className="floor-item__label">{floor.label}</span>
                <span className="floor-item__area">{floor.area}</span>
              </div>
              <svg className="floor-item__arrow" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M6 12l4-4-4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </li>
        ))}
      </ul>

      <div className="floor-panel__footer">
        <div className="floor-panel__tag">
          <span className="floor-panel__tag-dot" />
          Live model highlight enabled
        </div>
      </div>
    </div>
  );
};

export default FloorPanel;
