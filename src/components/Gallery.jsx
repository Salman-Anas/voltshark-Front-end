import { useEffect, useRef, useState } from 'react';
import { gsap, useGSAP, prefersReducedMotion } from '../lib/motion.js';
import { images } from '../lib/bikes.js';
import { useSwipe } from '../lib/useSwipe.js';
import { Arrow } from './WalkAround.jsx';
import './Gallery.css';

const pad = (n) => String(n).padStart(2, '0');

const KIND_CAPTION = { battery: 'Battery box', motor: 'Hub motor up close' };

export default function Gallery({ bike }) {
  const root = useRef(null);
  const [active, setActive] = useState(0);
  const [ratios, setRatios] = useState({});
  const first = useRef(true);
  const SHOTS = images(bike).map((img, i) => ({
    src: img.url,
    ratio: ratios[img.url] ?? 16 / 9,
    caption: img.title || KIND_CAPTION[img.kind] || `Photo ${i + 1}`,
  }));

  // Photo shapes vary (admin uploads), so measure each one before laying out the strip.
  useEffect(() => {
    let live = true;
    SHOTS.forEach(({ src }) => {
      const img = new Image();
      img.onload = () => live && setRatios((r) => ({ ...r, [src]: img.naturalWidth / img.naturalHeight }));
      img.src = src;
    });
    return () => (live = false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bike._id]);

  const clamp = (i) => Math.max(0, Math.min(SHOTS.length - 1, i));
  const go = (i) => setActive(clamp(i));
  const step = (dir) => setActive((a) => clamp(a + dir));
  const swipe = useSwipe(step);

  // Slide the strip so the active photo sits in the middle of the screen.
  useGSAP(
    () => {
      const track = root.current.querySelector('.gallery__track');
      const items = track.children;
      const center = () => {
        const el = items[active];
        return track.parentElement.clientWidth / 2 - (el.offsetLeft + el.offsetWidth / 2);
      };
      const instant = first.current || prefersReducedMotion();
      first.current = false;
      gsap.to(track, { x: center, duration: instant ? 0 : 0.9, ease: 'expo.out', overwrite: true });

      const onResize = () => gsap.set(track, { x: center() });
      window.addEventListener('resize', onResize);
      return () => window.removeEventListener('resize', onResize);
    },
    { scope: root, dependencies: [active, ratios] }
  );

  useGSAP(
    () => {
      gsap.from('.gallery__img', {
        y: 60,
        autoAlpha: 0,
        stagger: 0.06,
        duration: 1,
        ease: 'expo.out',
        clearProps: 'transform',
        scrollTrigger: { trigger: root.current, start: 'top 70%' },
      });
    },
    { scope: root }
  );

  return (
    <section
      className="gallery"
      id="gallery"
      ref={root}
      aria-roledescription="carousel"
      aria-labelledby="gallery-title"
      {...swipe}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') step(1);
        if (e.key === 'ArrowLeft') step(-1);
      }}
    >
      <div className="wrap gallery__head">
        <h2 id="gallery-title">In the showroom</h2>
        <p className="lede">Every angle of the {bike.name}. Tap a photo or use the arrows.</p>
      </div>

      <div className="gallery__stage">
        <div className="gallery__track">
          {SHOTS.map((s, i) => (
            <figure
              className={`gallery__item${i === active ? ' is-active' : ''}`}
              key={`${s.src}-${i}`}
              style={{ '--ratio': s.ratio }}
              onClick={() => go(i)}
              aria-hidden={i !== active}
              data-cursor={i === active ? undefined : 'View'}
            >
              <div className="gallery__img">
                <img src={s.src} alt={`Voltshark ${bike.name}: ${s.caption.toLowerCase()}`} loading="lazy" draggable="false" />
              </div>
            </figure>
          ))}
        </div>

        <button className="arrow-btn gallery__arrow gallery__arrow--prev" onClick={() => step(-1)} disabled={active === 0} aria-label="Previous photo" data-cursor="Prev">
          <Arrow dir="prev" />
        </button>
        <button className="arrow-btn gallery__arrow gallery__arrow--next" onClick={() => step(1)} disabled={active === SHOTS.length - 1} aria-label="Next photo" data-cursor="Next">
          <Arrow dir="next" />
        </button>
      </div>

      <div className="wrap gallery__foot">
        <p className="gallery__caption" aria-live="polite">
          <strong>{pad(active + 1)}</strong> / {pad(SHOTS.length)} <span>{SHOTS[active].caption}</span>
        </p>
        <div className="gallery__thumbs">
          {SHOTS.map((s, i) => (
            <button key={`${s.src}-${i}`} className={i === active ? 'is-active' : ''} onClick={() => go(i)} aria-label={`Show photo ${i + 1}: ${s.caption}`} aria-current={i === active}>
              <img src={s.src} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
