import { useEffect, useRef, useState } from 'react';
import { gsap, useGSAP, prefersReducedMotion, isFinePointer } from '../lib/motion.js';
import { bikePath } from '../lib/router.js';
import { expandTo, curtainTo } from '../lib/transition.js';
import { availabilityBadge, coverImage, decimalsOf, formatPrice } from '../lib/bikes.js';
import { MiniGauge, BikeSilhouette } from './Gauge.jsx';
import { Arrow } from './WalkAround.jsx';
import './Picker.css';

export const Bolt = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 2 4 14h6.5L9 22l11-13h-7z" /></svg>
);

const max = (bikes, k) => Math.max(...bikes.map((b) => Number(b[k]) || 0), 1);

// Count every [data-count] inside `scope` up from zero.
export function countUp(tl, scope, at = 0, duration = 1.4) {
  if (!scope) return;
  scope.querySelectorAll('[data-count]').forEach((el) => {
    const end = Number(el.dataset.count);
    const dec = Number(el.dataset.decimals || 0);
    const o = { v: 0 };
    tl.to(o, { v: end, duration, ease: 'power3.out', onUpdate: () => (el.textContent = o.v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec })) }, at);
  });
}

export function ModelCard({ bike, index, scale, compact = false }) {
  const media = useRef(null);
  const card = useRef(null);
  const cover = coverImage(bike);
  const badge = availabilityBadge(bike);

  // Gentle 3D tilt that follows the pointer on desktop.
  useEffect(() => {
    const el = card.current;
    if (!isFinePointer() || prefersReducedMotion()) return;
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' });
    const move = (e) => {
      const b = el.getBoundingClientRect();
      const x = (e.clientX - b.left) / b.width;
      const y = (e.clientY - b.top) / b.height;
      ry((x - 0.5) * 8);
      rx((0.5 - y) * 6);
      el.style.setProperty('--mx', `${x * 100}%`);
      el.style.setProperty('--my', `${y * 100}%`);
    };
    const leave = () => { rx(0); ry(0); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, []);

  const open = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    e.preventDefault();
    if (cover) expandTo(bikePath(bike.slug), media.current);
    else curtainTo(bikePath(bike.slug));
  };

  return (
    <div className="mcard-wrap">
      <a className={`mcard${compact ? ' mcard--compact' : ''}`} href={bikePath(bike.slug)} onClick={open} ref={card} data-cursor="Explore">
        <div className="mcard__media" ref={media}>
          <span className="mcard__glow" aria-hidden="true" />
          {cover ? (
            <img src={cover.url} alt={`Voltshark ${bike.name}`} loading={index < 3 ? 'eager' : 'lazy'} draggable="false" />
          ) : (
            <BikeSilhouette className="is-drawing" />
          )}
          <span className="mcard__index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          <span className={`badge badge--${badge.tone} mcard__badge`}>{badge.label}</span>
        </div>
        <div className="mcard__body">
          <h2 className="mcard__name">
            <small>Voltshark</small>
            <span>{bike.name}</span>
          </h2>
          {!compact && bike.tagline && <p className="mcard__tag">{bike.tagline}</p>}
          <div className="mcard__gauges">
            <MiniGauge value={bike.topSpeed} frac={bike.topSpeed / scale.topSpeed} unit="km/h" label="Top speed" decimals={decimalsOf(bike.topSpeed)} />
            <MiniGauge value={bike.mileage} frac={bike.mileage / scale.mileage} unit="km" label="Average" decimals={decimalsOf(bike.mileage)} tone="strip" />
            <MiniGauge value={bike.chargeTime} frac={bike.chargeTime / scale.chargeTime} unit="hours" label="Charge" decimals={decimalsOf(bike.chargeTime)} tone="red" />
          </div>
          <div className="mcard__foot">
            <span className="mcard__price">
              <small>{bike.price > 0 ? 'Price' : ''}</small>
              {formatPrice(bike.price)}
            </span>
            <span className="mcard__go" aria-hidden="true">
              <Arrow dir="next" />
            </span>
          </div>
        </div>
        <span className="mcard__shine" aria-hidden="true" />
      </a>
    </div>
  );
}

export const scaleFor = (bikes) => ({ topSpeed: max(bikes, 'topSpeed') * 1.15, mileage: max(bikes, 'mileage') * 1.15, chargeTime: max(bikes, 'chargeTime') * 1.15 });

function Compare({ bikes }) {
  const root = useRef(null);
  const rows = [
    { key: 'topSpeed', label: 'Top speed', unit: 'km/h', note: 'Higher is faster' },
    { key: 'mileage', label: 'Average per charge', unit: 'km', note: 'How far a full battery takes you' },
    { key: 'chargeTime', label: 'Charging time', unit: 'h', note: 'Empty to full on a home socket' },
    { key: 'price', label: 'Price', unit: '', note: 'Pakistani rupees' },
  ];

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.utils.toArray('.compare__card').forEach((card) => {
          const tl = gsap.timeline({ scrollTrigger: { trigger: card, start: 'top 85%' } });
          tl.from(card, { y: 50, autoAlpha: 0, duration: 0.8, ease: 'expo.out' })
            .from(card.querySelectorAll('.compare__fill'), { scaleX: 0, duration: 1.1, stagger: 0.12, ease: 'expo.out' }, 0.2);
          countUp(tl, card, 0.2, 1.1);
        });
      });
      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <section className="compare" id="compare" ref={root} aria-labelledby="compare-title">
      <div className="wrap">
        <div className="compare__head">
          <h2 id="compare-title">Side by side</h2>
          <p className="lede">The numbers that matter for a daily ride, for every model in the range.</p>
        </div>
        <div className="compare__grid">
          {rows.map((r) => {
            const top = max(bikes, r.key);
            return (
              <div className="compare__card" key={r.key}>
                <h3>{r.label}</h3>
                <p className="compare__note">{r.note}</p>
                <ul>
                  {bikes.map((b) => {
                    const v = Number(b[r.key]) || 0;
                    const best = r.key === 'chargeTime' || r.key === 'price' ? v > 0 && v === Math.min(...bikes.map((x) => x[r.key]).filter((x) => x > 0)) : v === top;
                    return (
                      <li key={b._id} className={best ? 'is-best' : ''}>
                        <a href={bikePath(b.slug)} onClick={(e) => { e.preventDefault(); curtainTo(bikePath(b.slug)); }}>{b.name}</a>
                        <span className="compare__track"><span className="compare__fill" style={{ transform: `scaleX(${Math.max(v / top, 0.02)})` }} /></span>
                        <strong>
                          {r.key === 'price' ? (
                            v > 0 ? <>Rs <span data-count={v}>{v.toLocaleString('en-US')}</span></> : 'On request'
                          ) : (
                            <><span data-count={v} data-decimals={decimalsOf(v)}>{v}</span> {r.unit}</>
                          )}
                        </strong>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default function Picker({ bikes, ready }) {
  const root = useRef(null);
  const rail = useRef(null);
  const [active, setActive] = useState(0);
  const scale = scaleFor(bikes);

  useGSAP(
    () => {
      if (!ready) return;
      const reduce = prefersReducedMotion();
      if (reduce) {
        gsap.set('.picker__charge', { backgroundPosition: '0% 0' });
        return;
      }
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.from('.picker__strip', { opacity: 0, duration: 0.9, stagger: 0.12, ease: 'rough({ strength: 3, points: 14, taper: "out", randomize: true })' })
        .from('.picker__head .eyebrow', { y: 20, autoAlpha: 0, duration: 0.6 }, 0.2)
        .from('.picker__line', { yPercent: 110, duration: 1, stagger: 0.1, ease: 'expo.out' }, 0.3)
        .to('.picker__charge', { backgroundPosition: '0% 0', duration: 1.4, ease: 'power2.inOut' }, 0.8)
        .from('.picker__head .lede', { y: 20, autoAlpha: 0, duration: 0.7 }, 0.9)
        .from('.mcard-wrap', { y: 120, autoAlpha: 0, rotationX: -18, transformPerspective: 900, duration: 1.2, stagger: 0.14, ease: 'expo.out' }, 0.7)
        .from('.mcard__media', { clipPath: 'inset(100% 0 0 0 round 18px)', duration: 1.1, stagger: 0.14, ease: 'expo.inOut' }, 0.75)
;
      root.current.querySelectorAll('.mcard .mini').forEach((m, i) => {
        const end = Number(m.style.getPropertyValue('--p'));
        tl.fromTo(m, { '--p': 0 }, { '--p': end, duration: 1.4, ease: 'power3.inOut' }, 1.3 + i * 0.05);
      });
      root.current.querySelectorAll('.mcard__gauges').forEach((g) => countUp(tl, g, 1.3, 1.4));
    },
    { scope: root, dependencies: [ready] }
  );

  // Which card is in view on the phone carousel.
  const onScroll = () => {
    const el = rail.current;
    const card = el.querySelector('.mcard-wrap');
    if (!card) return;
    setActive(Math.round(el.scrollLeft / (card.offsetWidth + parseFloat(getComputedStyle(el).columnGap || 0))));
  };
  const goTo = (i) => {
    const card = rail.current.children[i];
    rail.current.scrollTo({ left: card.offsetLeft - rail.current.offsetLeft - (rail.current.clientWidth - card.offsetWidth) / 2, behavior: 'smooth' });
  };

  return (
    <>
      <section className="picker" id="top" ref={root} aria-labelledby="picker-title">
        <div className="picker__strips" aria-hidden="true">
          <span className="picker__strip" />
          <span className="picker__strip" />
          <span className="picker__strip" />
        </div>
        <div className="picker__glow" aria-hidden="true" />

        <div className="wrap picker__head">
          <p className="eyebrow"><Bolt /> {bikes.length} electric {bikes.length === 1 ? 'model' : 'models'}</p>
          <h1 className="picker__title" id="picker-title">
            <span className="picker__mask"><span className="picker__line">Pick your</span></span>
            <span className="picker__mask"><span className="picker__line"><span className="picker__charge">Voltshark</span></span></span>
          </h1>
          <p className="lede">No petrol and no oil changes, whichever you choose. Tap a bike to see it up close, take it for a spin on the dash and check what's in stock.</p>
        </div>

        <div className={`picker__rail${bikes.length >= 4 ? ' picker__rail--many' : ''}`} ref={rail} onScroll={onScroll} style={{ '--count': bikes.length }}>
          {bikes.map((b, i) => <ModelCard key={b._id} bike={b} index={i} scale={scale} />)}
        </div>

        {bikes.length > 1 && (
          <div className="picker__dots" role="tablist" aria-label="Models">
            {bikes.map((b, i) => (
              <button key={b._id} role="tab" aria-selected={i === active} aria-label={b.name} className={i === active ? 'is-on' : ''} onClick={() => goTo(i)} />
            ))}
          </div>
        )}
      </section>
      {bikes.length > 1 && <Compare bikes={bikes} />}
    </>
  );
}
