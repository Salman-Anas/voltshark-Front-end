import { useEffect, useRef } from 'react';
import { gsap, useGSAP, prefersReducedMotion } from '../lib/motion.js';
import './Loader.css';

function preload(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = img.onerror = resolve;
    img.src = src;
  });
}

// Waits for `assets` (image URLs) to arrive and load. Shows `error` with a retry button if the data can't be fetched.
export default function Loader({ assets, error, onRetry, onDone }) {
  const root = useRef(null);
  const gate = useRef(null);
  if (!gate.current) {
    let open;
    gate.current = { promise: new Promise((r) => (open = r)), open };
  }

  useEffect(() => {
    if (assets) Promise.all(assets.filter(Boolean).map(preload)).then(gate.current.open);
  }, [assets]);

  useGSAP(
    () => {
      if (prefersReducedMotion()) {
        gate.current.promise.then(onDone);
        return;
      }
      const state = { p: 0 };
      const pct = root.current.querySelector('.loader__pct');
      const fill = root.current.querySelector('.loader__fill');
      const render = (v) => {
        pct.textContent = Math.round(v);
        fill.style.transform = `scaleX(${v / 100})`;
      };
      const loaded = gate.current.promise;

      // Count to 92 over a minimum show time, then finish once the hero images are in.
      gsap.to(state, {
        p: 92,
        duration: 1.6,
        ease: 'power2.inOut',
        onUpdate: () => render(state.p),
        onComplete: () =>
          loaded.then(() => gsap.to(state, { p: 100, duration: 0.25, onUpdate: () => render(state.p), onComplete: finish })),
      });

      function finish() {
        gsap
          .timeline({ onComplete: onDone })
          .to('.loader__battery', { boxShadow: '0 0 60px 6px rgba(255,213,140,0.55)', duration: 0.18, yoyo: true, repeat: 1 })
          .to('.loader__inner', { autoAlpha: 0, y: -20, duration: 0.4, ease: 'power2.in' }, '+=0.05')
          .to(root.current, { clipPath: 'inset(0 0 100% 0)', duration: 0.8, ease: 'expo.inOut' }, '-=0.1');
      }
    },
    { scope: root }
  );

  return (
    <div className="loader" ref={root} role="status" aria-label="Loading">
      <div className="loader__inner">
        <div className="loader__battery">
          <span className="loader__fill" />
          <span className="loader__cap" />
        </div>
        <p className="loader__readout">
          <span className="loader__pct">0</span>
          <span className="loader__unit">%</span>
        </p>
        {error ? (
          <div className="loader__error" role="alert">
            <p>{error}</p>
            <button className="btn" onClick={onRetry}>Try again</button>
          </div>
        ) : (
          <p className="loader__label">Charging up</p>
        )}
      </div>
    </div>
  );
}
