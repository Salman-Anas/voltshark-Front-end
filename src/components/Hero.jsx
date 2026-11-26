import { useRef } from 'react';
import { gsap, useGSAP, prefersReducedMotion, isFinePointer } from '../lib/motion.js';
import { scrollToTarget } from '../lib/scroll.js';
import { coverImage } from '../lib/bikes.js';
import { BikeSilhouette } from './Gauge.jsx';
import './Hero.css';

export default function Hero({ bike, ready }) {
  const root = useRef(null);
  const cover = coverImage(bike);
  const stage = useRef(null);

  // Intro sequence + scroll-out. Runs once the loader has finished.
  useGSAP(
    () => {
      if (!ready) return;
      const reduce = prefersReducedMotion();
      const light = stage.current;
      const spot = { r: 0, x: 52, y: 52 };
      const paint = () => {
        light.style.setProperty('--sr', `${spot.r}%`);
        light.style.setProperty('--sx', `${spot.x}%`);
        light.style.setProperty('--sy', `${spot.y}%`);
      };

      if (reduce) {
        gsap.set('.hero__charge', { backgroundPosition: '0% 0' });
        spot.r = 160;
        paint();
        return;
      }

      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.from('.hero__strip', {
        opacity: 0,
        duration: 0.9,
        stagger: 0.12,
        ease: 'rough({ strength: 3, points: 14, taper: "out", randomize: true })',
      })
        .to(spot, { r: 30, duration: 1.4, ease: 'expo.out', onUpdate: paint }, 0.2)
        .from('.hero__bike', { scale: 1.08, duration: 2.2, ease: 'expo.out' }, 0.1)
        .from('.hero__brand', { yPercent: 110, duration: 0.9 }, 0.45)
        .from('.hero__model', { yPercent: 105, duration: 1.1, ease: 'expo.out' }, 0.5)
        .to('.hero__charge', { backgroundPosition: '0% 0', duration: 1.6, ease: 'power2.inOut' }, 0.9)
        .from('.hero__copy > *', { y: 24, autoAlpha: 0, stagger: 0.1, duration: 0.8 }, 1.2)
        .from('.hero__cue', { autoAlpha: 0, duration: 0.6 }, 1.8);

      // Spotlight follows the pointer; after a moment of stillness the whole bike lights up.
      const toX = gsap.quickTo(spot, 'x', { duration: 0.6, ease: 'power3', onUpdate: paint });
      const toY = gsap.quickTo(spot, 'y', { duration: 0.6, ease: 'power3', onUpdate: paint });
      const parX = gsap.quickTo('.hero__bike', 'x', { duration: 1.2, ease: 'power3' });
      const parY = gsap.quickTo('.hero__bike', 'y', { duration: 1.2, ease: 'power3' });
      let idle;
      const floodLights = () => gsap.to(spot, { r: 140, duration: 1.6, ease: 'power2.inOut', onUpdate: paint });
      const narrow = () => gsap.to(spot, { r: 30, duration: 0.6, ease: 'power3.out', onUpdate: paint, overwrite: 'auto' });

      const onMove = (e) => {
        const b = light.getBoundingClientRect();
        toX(((e.clientX - b.left) / b.width) * 100);
        toY(((e.clientY - b.top) / b.height) * 100);
        parX((e.clientX / window.innerWidth - 0.5) * -24);
        parY((e.clientY / window.innerHeight - 0.5) * -14);
        if (spot.r > 60) narrow();
        clearTimeout(idle);
        idle = setTimeout(floodLights, 2600);
      };

      const section = root.current;
      if (isFinePointer()) {
        section.addEventListener('pointermove', onMove);
        idle = setTimeout(floodLights, 4200);
      } else {
        // Touch screens: a slow sweep across the bike, then full lights.
        tl.to(spot, { keyframes: [{ x: 30, y: 45 }, { x: 70, y: 60 }, { x: 50, y: 50 }], duration: 3.2, ease: 'sine.inOut', onUpdate: paint }, 1.4)
          .to(spot, { r: 140, duration: 1.4, ease: 'power2.inOut', onUpdate: paint });
      }

      gsap
        .timeline({ scrollTrigger: { trigger: section, start: 'top top', end: 'bottom top', scrub: true } })
        .to(stage.current, { yPercent: 12, ease: 'none' }, 0)
        .to('.hero__text', { yPercent: -30, autoAlpha: 0, ease: 'none' }, 0)
        .to('.hero__strip', { scaleY: 1.6, opacity: 0.2, ease: 'none' }, 0);

      return () => {
        section.removeEventListener('pointermove', onMove);
        clearTimeout(idle);
      };
    },
    { scope: root, dependencies: [ready, bike._id] }
  );

  return (
    <section className="hero" id="top" ref={root}>
      <div className="hero__strips" aria-hidden="true">
        <span className="hero__strip" />
        <span className="hero__strip" />
        <span className="hero__strip" />
      </div>

      <div className="hero__stage" ref={stage}>
        <div className="hero__bike">
          {cover ? (
            <>
              <img className="hero__img hero__img--dim" src={cover.url} alt="" aria-hidden="true" />
              <img className="hero__img hero__img--lit" src={cover.url} alt={`Voltshark ${bike.name} electric motorcycle`} fetchpriority="high" />
            </>
          ) : (
            <BikeSilhouette className="hero__silhouette is-drawing" />
          )}
        </div>
      </div>

      <div className="hero__text wrap">
        <h1 className="hero__title">
          <span className="hero__mask"><span className="hero__brand">Voltshark</span></span>
          <span className="hero__mask">
            <span className="hero__model">
              <span className="hero__charge">{bike.name}</span>
            </span>
          </span>
        </h1>
        <div className="hero__copy">
          {(bike.tagline || bike.description) && <p className="lede">{bike.tagline || bike.description}</p>}
          <div className="hero__ctas">
            <button className="btn btn--gold" onClick={() => scrollToTarget('#buy')}>Price and availability</button>
            <button className="btn" onClick={() => scrollToTarget('#ride')}>Take it for a spin</button>
          </div>
        </div>
      </div>

      <div className="hero__cue" aria-hidden="true">
        <span className="hero__cue-line" />
        <span>Scroll</span>
      </div>
    </section>
  );
}
