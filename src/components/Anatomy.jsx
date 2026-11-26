import { useRef, useState } from 'react';
import { gsap, useGSAP } from '../lib/motion.js';
import { assetUrl } from '../lib/api.js';
import './Anatomy.css';

export default function Anatomy({ bike }) {
  const root = useRef(null);
  const HOTSPOTS = bike.anatomy.hotspots.map((h, i) => ({ ...h, id: String(i) }));
  const [activeId, setActiveId] = useState('0');
  const active = HOTSPOTS.find((h) => h.id === activeId) ?? HOTSPOTS[0];

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap
          .timeline({ scrollTrigger: { trigger: '.anatomy__figure', start: 'top 75%' } })
          .from('.anatomy__figure img', { clipPath: 'inset(0 50% 0 50%)', scale: 1.1, duration: 1.4, ease: 'expo.inOut' })
          .from('.anatomy__dot', { scale: 0, autoAlpha: 0, stagger: 0.08, duration: 0.5, ease: 'back.out(3)' }, '-=0.4');
      });
      return () => mm.revert();
    },
    { scope: root }
  );

  useGSAP(
    () => {
      gsap.fromTo('.anatomy__panel-inner', { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power3.out' });
    },
    { scope: root, dependencies: [activeId] }
  );

  return (
    <section className="anatomy" ref={root} aria-labelledby="anatomy-title">
      <div className="wrap anatomy__head">
        <h2 id="anatomy-title">Every part, up close</h2>
        <p className="lede">Tap the lights on the {bike.name} to see what each part does.</p>
      </div>

      <div className="anatomy__stage wrap">
        <figure className="anatomy__figure">
          <img src={assetUrl(bike.anatomy.image)} alt={`Voltshark ${bike.name}, with the main parts marked`} loading="lazy" />
          {HOTSPOTS.map((h) => (
            <button
              key={h.id}
              className={`anatomy__dot${h.id === activeId ? ' is-active' : ''}`}
              style={{ left: `${h.x}%`, top: `${h.y}%` }}
              onClick={() => setActiveId(h.id)}
              onMouseEnter={() => setActiveId(h.id)}
              aria-label={h.title}
              aria-pressed={h.id === activeId}
              aria-controls="anatomy-panel"
            >
              <span />
            </button>
          ))}
        </figure>

        <div className="anatomy__panel" id="anatomy-panel" aria-live="polite">
          <div className="anatomy__panel-inner" key={active.id}>
            <h3>{active.title}</h3>
            <p>{active.body}</p>
          </div>
          <ul className="anatomy__list">
            {HOTSPOTS.map((h) => (
              <li key={h.id}>
                <button className={h.id === activeId ? 'is-active' : ''} onClick={() => setActiveId(h.id)}>
                  {h.title}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
