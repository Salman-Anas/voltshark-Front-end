import { formatNumber } from '../lib/bikes.js';
import './Gauge.css';

// 270° of a r=42 circle, starting bottom-left and running clockwise.
export const ARC = 197.92;
export const RING = 263.89;

// Point on the gauge face for a fraction 0..1 of the sweep.
export function polar(frac, r) {
  const a = ((135 + 270 * frac) * Math.PI) / 180;
  return [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
}

// Small arc gauge. The arc fill follows the --p custom property, so it can be tweened from outside.
export function MiniGauge({ value, frac, unit, label, decimals = 0, tone = 'gold' }) {
  return (
    <div className={`mini mini--${tone}`} style={{ '--p': Math.min(Math.max(frac, 0), 1) }}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <g transform="rotate(135 50 50)">
          <circle className="mini__track" cx="50" cy="50" r="42" />
          <circle className="mini__arc" cx="50" cy="50" r="42" />
        </g>
      </svg>
      <div className="mini__readout">
        <span className="mini__num" data-count={value} data-decimals={decimals}>{formatNumber(value, decimals)}</span>
        <small>{unit}</small>
      </div>
      <span className="mini__label">{label}</span>
    </div>
  );
}

// Line drawing of a commuter bike, for models that don't have photos yet.
export function BikeSilhouette({ className = '', label = 'Photos coming soon' }) {
  return (
    <div className={`silhouette ${className}`}>
      <svg viewBox="0 0 400 240" aria-hidden="true">
        <g className="silhouette__lines">
          <circle cx="95" cy="172" r="52" pathLength="1" />
          <circle cx="95" cy="172" r="40" pathLength="1" className="silhouette__thin" />
          <circle cx="95" cy="172" r="15" pathLength="1" />
          <circle cx="312" cy="172" r="52" pathLength="1" />
          <circle cx="312" cy="172" r="40" pathLength="1" className="silhouette__thin" />
          <circle cx="312" cy="172" r="8" pathLength="1" />
          <path d="M95 172 L196 162 L222 168" pathLength="1" />
          <path d="M150 96 L268 90 L218 166" pathLength="1" />
          <path d="M140 104 L104 160" pathLength="1" />
          <path d="M312 172 L284 72" pathLength="1" />
          <path d="M284 72 L262 60 M284 72 L304 58" pathLength="1" />
          <circle cx="298" cy="94" r="10" pathLength="1" />
          <path d="M206 92 Q222 66 262 72 Q274 78 270 92 Z" pathLength="1" />
          <path d="M116 92 L206 88 Q212 96 202 100 L122 102 Z" pathLength="1" />
          <path d="M44 154 Q56 108 112 112" pathLength="1" />
          <path d="M66 86 L142 86 M78 86 L84 102" pathLength="1" />
          <rect x="54" y="92" width="16" height="11" rx="3" pathLength="1" className="silhouette__tail" />
          <path d="M268 112 Q318 104 352 150" pathLength="1" className="silhouette__thin" />
          <rect x="196" y="100" width="50" height="56" rx="5" pathLength="1" />
        </g>
        <path className="silhouette__bolt" d="M224 110 L210 130 H221 L216 146 L233 124 H222 Z" />
      </svg>
      {label && <span className="silhouette__label">{label}</span>}
    </div>
  );
}
