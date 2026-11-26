import { useRef, useState } from 'react';
import { gsap, useGSAP, prefersReducedMotion } from '../lib/motion.js';
import { images } from '../lib/bikes.js';
import { useSwipe } from '../lib/useSwipe.js';
import './WalkAround.css';

const pad = (n) => String(n).padStart(2, '0');

export function Arrow({ dir }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={dir === 'prev' ? 'M15 5 8 12l7 7' : 'M9 5l7 7-7 7'} />
    </svg>
  );
}

export default function WalkAround({ bike }) {
  const root = useRef(null);
  const WALK_AROUND = images(bike).filter((i) => i.title);
  const tl = useRef(null);
  const current = useRef(0);
  const [active, setActive] = useState(0);
  const count = WALK_AROUND.length;

  const { contextSafe } = useGSAP(
    () => {
      gsap.set('.walk__shot', { zIndex: (i) => (i === 0 ? 2 : 0), clipPath: 'inset(0 0% 0 0%)' });
      gsap.set('.walk__copy', { autoAlpha: (i) => (i === 0 ? 1 : 0) });
    },
    { scope: root }
  );

  // Wipe the next shot in over the current one. Direction decides which edge it comes from.
  const go = contextSafe((step) => {
    tl.current?.progress(1);
    const from = current.current;
    const to = (from + step + count) % count;
    current.current = to;
    setActive(to);

    const q = gsap.utils.selector(root);
    const shots = q('.walk__shot');
    const copies = q('.walk__copy');
    const inImg = shots[to].querySelector('img');
    const outImg = shots[from].querySelector('img');

    gsap.set(shots, { zIndex: (i) => (i === to ? 2 : i === from ? 1 : 0) });

    if (prefersReducedMotion()) {
      gsap.set(copies, { autoAlpha: (i) => (i === to ? 1 : 0), y: 0 });
      return;
    }

    const fwd = step > 0;
    tl.current = gsap
      .timeline({ defaults: { ease: 'power3.inOut' } })
      .fromTo(shots[to], { clipPath: fwd ? 'inset(0 0% 0 100%)' : 'inset(0 100% 0 0%)' }, { clipPath: 'inset(0 0% 0 0%)', duration: 1 }, 0)
      .fromTo(inImg, { scale: 1.2, xPercent: fwd ? 6 : -6 }, { scale: 1, xPercent: 0, duration: 1.1 }, 0)
      .fromTo(outImg, { scale: 1, xPercent: 0, opacity: 1 }, { scale: 0.94, xPercent: fwd ? -5 : 5, opacity: 0.35, duration: 1 }, 0)
      .set(outImg, { scale: 1, xPercent: 0, opacity: 1 })
      .to(copies[from], { autoAlpha: 0, y: -24, duration: 0.35, ease: 'power2.in' }, 0)
      .fromTo(copies[to], { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out' }, 0.45);
  });

  const swipe = useSwipe((dir) => go(dir));

  return (
    <section
      className="walk"
      id="walk-around"
      ref={root}
      aria-roledescription="carousel"
      aria-label="Walk around the bike"
      {...swipe}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1);
        if (e.key === 'ArrowLeft') go(-1);
      }}
    >
      <div className="walk__frame">
        {WALK_AROUND.map((v, i) => (
          <figure className="walk__shot" key={v.url} aria-hidden={i !== active} style={{ '--bg': `url("${v.url}")` }}>
            <img src={v.url} alt={`Voltshark ${bike.name}: ${v.title.toLowerCase()}`} loading={i ? 'lazy' : 'eager'} draggable="false" />
          </figure>
        ))}
        <div className="walk__shade" aria-hidden="true" />
      </div>

      {count > 1 && <>
      <button className="arrow-btn walk__arrow walk__arrow--prev" onClick={() => go(-1)} aria-label="Previous view" data-cursor="Prev">
        <Arrow dir="prev" />
      </button>
      <button className="arrow-btn walk__arrow walk__arrow--next" onClick={() => go(1)} aria-label="Next view" data-cursor="Next">
        <Arrow dir="next" />
      </button>
      </>}

      <div className="walk__overlay wrap">
        <div className="walk__copies" aria-live="polite">
          {WALK_AROUND.map((v, i) => (
            <div className="walk__copy" key={v.url} aria-hidden={i !== active}>
              <h2>{v.title}</h2>
              <p className="lede">{v.body}</p>
            </div>
          ))}
          <div className="walk__count" aria-hidden="true">
            <strong>{pad(active + 1)}</strong>
            <span className="walk__bars">
              {WALK_AROUND.map((v, i) => <span key={v.url} className={i === active ? 'is-on' : ''} />)}
            </span>
            <span>{pad(count)}</span>
          </div>
        </div>

      </div>
    </section>
  );
}
