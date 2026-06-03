import React, { useEffect, useRef } from 'react';
import './LoadingScreen.css';

interface LoadingScreenProps {
  progress: number; // 0–1
  onComplete?: () => void;
}

const LoadingScreen: React.FC<LoadingScreenProps> = ({ progress, onComplete }) => {
  const calledRef = useRef(false);

  useEffect(() => {
    if (progress >= 1 && !calledRef.current) {
      calledRef.current = true;
      // Slight delay so the bar visually fills to 100% before unmount
      const t = setTimeout(() => onComplete?.(), 600);
      return () => clearTimeout(t);
    }
  }, [progress, onComplete]);

  const pct = Math.round(Math.min(progress * 100, 100));

  return (
    <div className="loading-screen" aria-label="Loading architectural experience">
      {/* Animated SVG triangle logo */}
      <svg className="loading-logo" viewBox="0 0 80 70" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <polygon points="40,4 76,66 4,66" stroke="url(#triGrad)" strokeWidth="2" fill="none" strokeLinejoin="round" />
        <polygon points="40,16 65,60 15,60" fill="url(#triGrad)" opacity="0.15" />
        <defs>
          <linearGradient id="triGrad" x1="0" y1="0" x2="80" y2="70" gradientUnits="userSpaceOnUse">
            <stop stopColor="#38bdf8" />
            <stop offset="1" stopColor="#818cf8" />
          </linearGradient>
        </defs>
      </svg>

      <p className="loading-studio">VERTEX STUDIO</p>

      <div className="loading-bar-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="loading-bar-fill" style={{ width: `${pct}%` }} />
        <div className="loading-bar-glow" style={{ left: `${pct}%` }} />
      </div>

      <p className="loading-pct">{pct}%</p>
      <p className="loading-label">Rendering environment…</p>
    </div>
  );
};

export default LoadingScreen;
