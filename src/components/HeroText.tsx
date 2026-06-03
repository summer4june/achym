import React from 'react';
import './HeroText.css';

interface HeroTextProps {
  visible: boolean;
}

const HeroText: React.FC<HeroTextProps> = ({ visible }) => {
  return (
    <div className={`hero-text ${visible ? 'hero-text--visible' : ''}`} aria-live="polite">
      <p className="hero-text__overline">Vertex Studio — Architecture</p>
      <h1 className="hero-text__headline">
        A Creative<br />
        <span className="hero-text__gradient">Studio</span>
      </h1>
      <p className="hero-text__sub">
        Designing tomorrow's skylines — one triangular floor plate at a time.
      </p>
      <div className="hero-text__scroll-hint" aria-label="Scroll to explore">
        <div className="hero-text__scroll-line" />
        <span>Scroll to explore</span>
      </div>
    </div>
  );
};

export default HeroText;
