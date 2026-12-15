import React from 'react';
import jspmLogoImg from '../assets/jspm-logo.jpeg';
import rscoeEmblemImg from '../assets/rscoe-emblem.png';

/**
 * Reusable official RSCOE institutional masthead & letterhead component.
 * Uses the authentic JSPM and RSCOE logos paired with sharp HTML typography
 * in a balanced three-section layout for screen and A4 print layouts.
 */
export function CollegeHeader({
  variant = 'app',
  showDivider = false,
  dividerColor = '#1e293b',
  className = '',
  style = {}
}) {
  const isDoc = variant === 'document';

  return (
    <div
      className={`rscoe-college-header ${isDoc ? 'rscoe-college-header--doc' : 'rscoe-college-header--app'} ${className}`.trim()}
      style={{
        backgroundColor: '#ffffff',
        width: '100%',
        boxSizing: 'border-box',
        pageBreakInside: 'avoid',
        breakInside: 'avoid',
        ...(isDoc && showDivider
          ? {
              borderBottom: `2px solid ${dividerColor}`,
              marginBottom: '1rem',
              paddingBottom: '0.65rem'
            }
          : {}),
        ...style
      }}
    >
      <div className="rscoe-college-header__inner">
        {/* Left Section: JSPM Logo */}
        <div className="rscoe-college-header__logo-wrap rscoe-college-header__logo-wrap--left">
          <img
            src={jspmLogoImg}
            alt="JSPM Official Logo"
            className="rscoe-college-header__logo rscoe-college-header__logo--jspm"
          />
        </div>

        {/* Center Section: Institutional Identity */}
        <div className="rscoe-college-header__center">
          <div className="rscoe-college-header__trust">JSPM&apos;s</div>
          <div className="rscoe-college-header__college">
            Rajarshi Shahu College of Engineering, Tathawade Pune-33
          </div>
          <div className="rscoe-college-header__affiliation">
            (An Empowered Autonomous Institute Affiliated to Savitribai Phule Pune University, Pune)
          </div>
          <div className="rscoe-college-header__department">
            Department of Computer Engineering
          </div>
        </div>

        {/* Right Section: RSCOE Emblem */}
        <div className="rscoe-college-header__logo-wrap rscoe-college-header__logo-wrap--right">
          <img
            src={rscoeEmblemImg}
            alt="RSCOE Institutional Emblem"
            className="rscoe-college-header__logo rscoe-college-header__logo--rscoe"
          />
        </div>
      </div>
    </div>
  );
}

export default CollegeHeader;
