import { useRef } from 'react';
import { gsap, useGSAP } from '../lib/motion.js';
import { imageOfKind } from '../lib/bikes.js';
import './Powertrain.css';

export default function Powertrain({ bike }) {
  const root = useRef(null);
  const battery = imageOfKind(bike, 'battery');
  const motor = imageOfKind(bike, 'motor');

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (battery) gsap.fromTo(
          '.power__battery img',
          { clipPath: 'inset(18% 30% 18% 30% round 12px)', scale: 1.15 },
          {
            clipPath: 'inset(0% 0% 0% 0% round 6px)',
            scale: 1,
            duration: 1.4,
            ease: 'expo.inOut',
            scrollTrigger: { trigger: '.power__battery', start: 'top 75%' },
          }
        );

        const path = root.current.querySelector('.power__wire-path');
        if (path) {
        const len = path.getTotalLength();
        gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
        gsap
          .timeline({ scrollTrigger: { trigger: '.power__wire', start: 'top 70%', end: 'bottom 40%', scrub: 0.6 } })
          .to(path, { strokeDashoffset: 0, ease: 'none' }, 0)
          .to('.power__spark', { motionPath: { path, align: path, alignOrigin: [0.5, 0.5] }, ease: 'none' }, 0);
        }

        if (motor) gsap.fromTo(
          '.power__motor img',
          { rotate: -14, scale: 1.2 },
          { rotate: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: '.power__motor', start: 'top bottom', end: 'bottom top', scrub: true } }
        );

        gsap.utils.toArray('.power__text').forEach((el) =>
          gsap.from(el.children, { y: 40, autoAlpha: 0, stagger: 0.12, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 80%' } })
        );
      });
      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <section className="power" ref={root} aria-labelledby="power-title">
      <div className="wrap">
        <h2 id="power-title" className="power__title">Battery to wheel. Nothing in between.</h2>

        {battery && (
        <div className="power__row power__row--battery">
          <figure className="power__battery">
            <img src={battery.url} alt={`The ${bike.name} battery box, mounted in the frame`} loading="lazy" />
          </figure>
          <div className="power__text">
            <h3>{battery.title || 'A battery where the engine was'}</h3>
            <p>
              {battery.body ||
                `The ${bike.battery || 'lithium'} pack sits low in the frame, so the bike feels planted at walking pace and in traffic. Charge it from a regular home socket in about ${bike.chargeTime} hours.`}
            </p>
          </div>
        </div>
        )}

        {battery && motor && (
        <div className="power__wire" aria-hidden="true">
        <svg viewBox="0 0 1000 260" preserveAspectRatio="none">
          <defs>
            <linearGradient id="wire" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffd58c" />
              <stop offset="0.6" stopColor="#e2a93b" />
              <stop offset="1" stopColor="#e0242c" />
            </linearGradient>
          </defs>
          <path className="power__wire-ghost" d="M180 0 C 180 120, 820 120, 820 260" />
          <path className="power__wire-path" d="M180 0 C 180 120, 820 120, 820 260" />
        </svg>
          <span className="power__spark" />
        </div>
        )}

        {motor && (
        <div className="power__row power__row--motor">
          <div className="power__text">
            <h3>{motor.title || `${bike.motor || 'Hub motor'}, inside the wheel`}</h3>
            <p>
              {motor.body ||
                "The motor is built into the rear hub and drives the wheel directly. There's no chain to oil, no clutch and no gears. Twist the throttle and go."}
            </p>
          </div>
          <figure className="power__motor">
            <img src={motor.url} alt={`Close-up of the ${bike.name} hub motor in the rear wheel`} loading="lazy" />
          </figure>
        </div>
        )}
      </div>
    </section>
  );
}
