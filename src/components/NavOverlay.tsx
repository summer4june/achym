import React, { useEffect, useRef } from 'react';
import './NavOverlay.css';

interface NavOverlayProps {
  visible: boolean;
  stage: number;
  onScrollToDetails?: () => void;
}

const NavOverlay: React.FC<NavOverlayProps> = ({ visible, stage }) => {
  const navRef = useRef<HTMLElement>(null);

  // Fade in on visible
  useEffect(() => {
    if (!navRef.current) return;
    navRef.current.style.opacity = visible ? '1' : '0';
  }, [visible]);

  return (
    <nav ref={navRef} className="nav-overlay" aria-label="Main navigation">
      {/* Logo */}
      <a href="/" className="nav-logo" aria-label="Vertex Studio home">
        <svg viewBox="0 0 40 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <polygon
            points="20,2 38,34 2,34"
            stroke="url(#navGrad)"
            strokeWidth="1.5"
            fill="none"
            strokeLinejoin="round"
          />
          <polygon points="20,10 32,30 8,30" fill="url(#navGrad)" opacity="0.25" />
          <defs>
            <linearGradient id="navGrad" x1="0" y1="0" x2="40" y2="36" gradientUnits="userSpaceOnUse">
              <stop stopColor="#38bdf8" />
              <stop offset="1" stopColor="#818cf8" />
            </linearGradient>
          </defs>
        </svg>
        <span>VERTEX</span>
      </a>

      {/* Nav links */}
      <ul className="nav-links" role="list">
        <li><a href="#projects" className="nav-link">Projects</a></li>
        <li><a href="#about" className="nav-link">About</a></li>
        <li>
          <a href="#connect" className="nav-link nav-link--cta">
            Connect
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path d="M2 10L10 2M10 2H4M10 2V8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </a>
        </li>
      </ul>

      {/* Stage indicator dots */}
      <div className="nav-stage-dots" aria-label={`Stage ${stage + 1} of 4`} aria-live="polite">
        {[0, 1, 2, 3].map((s) => (
          <div
            key={s}
            className={`stage-dot ${s === stage ? 'stage-dot--active' : ''}`}
            aria-current={s === stage}
            title={['Floor Plan', 'Slab View', 'Full Tower', 'City Context'][s]}
          />
        ))}
      </div>
    </nav>
  );
};

export default NavOverlay;
