import { useRef } from 'react';
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion } from '../lib/motion.js';
import './Ticker.css';


function Bolt() {
  return (
    <svg className="ticker__bolt" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M13.5 2 4 14h6.5L9 22l11-13h-7z" />
    </svg>
  );
}

export default function Ticker({ bike }) {
  const root = useRef(null);
  const WORDS = ['Ride more', 'Pay less', 'Zero petrol', `${bike.topSpeed} km/h top speed`, `${bike.mileage} km per charge`, 'No oil changes'];

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const loop = gsap.to('.ticker__track', { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });
      loop.totalTime(loop.duration() * 500); // lets the loop run in reverse without hitting the start
      let dir = 1;
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top bottom',
        end: 'bottom top',
        onToggle: (self) => (self.isActive ? loop.play() : loop.pause()),
        onUpdate(self) {
          if (self.direction === dir) return;
          dir = self.direction;
          gsap.to(loop, { timeScale: dir, duration: 0.6, ease: 'power2.out', overwrite: true });
        },
      });
    },
    { scope: root }
  );

  const row = WORDS.map((w) => (
    <span className="ticker__item" key={w}>
      {w}
      <Bolt />
    </span>
  ));

  return (
    <div className="ticker" ref={root} aria-label={WORDS.join(', ')}>
      <div className="ticker__track" aria-hidden="true">
        {row}
        {row}
      </div>
    </div>
  );
}
