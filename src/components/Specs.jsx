import { useRef } from 'react';
import { gsap, useGSAP } from '../lib/motion.js';
import { decimalsOf, formatHours, formatPrice, swatchStyle } from '../lib/bikes.js';
import './Specs.css';

function specsFor(bike) {
  return [
    bike.motor && { label: 'Motor', text: bike.motor },
    bike.battery && { label: 'Battery', text: bike.battery, note: 'Lithium' },
    { label: 'Top speed', value: bike.topSpeed, unit: 'km/h' },
    { label: 'Average', value: bike.mileage, unit: 'km', prefix: 'up to', note: 'On one full charge' },
    { label: 'Charging time', value: bike.chargeTime, unit: 'h', note: `${formatHours(bike.chargeTime)}, empty to full on a home socket` },
    { label: 'Price', text: formatPrice(bike.price), note: bike.price > 0 ? 'Ex-showroom' : '' },
  ].filter(Boolean);
}

export default function Specs({ bike }) {
  const root = useRef(null);
  const SPECS = specsFor(bike);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.utils.toArray('.specs__row').forEach((row) => {
          const num = row.querySelector('[data-count]');
          const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 88%' } });
          tl.from(row.querySelector('.specs__line'), { scaleX: 0, duration: 1, ease: 'expo.out' })
            .from(row.querySelectorAll('.specs__label, .specs__value'), { yPercent: 60, autoAlpha: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out' }, 0.1);
          if (num) {
            const end = Number(num.dataset.count);
            const dec = Number(num.dataset.decimals || 0);
            const o = { v: 0 };
            tl.to(o, { v: end, duration: 1.4, ease: 'power3.out', onUpdate: () => (num.textContent = o.v.toFixed(dec)) }, 0.15);
          }
        });
        gsap.from('.specs__swatch', { scale: 0, autoAlpha: 0, stagger: 0.08, duration: 0.6, ease: 'back.out(3)', scrollTrigger: { trigger: '.specs__colors', start: 'top 90%' } });
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [bike._id] }
  );

  return (
    <section className="specs" id="specs" ref={root} aria-labelledby="specs-title">
      <div className="wrap specs__grid">
        <div className="specs__intro">
          <h2 id="specs-title">The numbers</h2>
          <p className="lede">{bike.description || 'Everything you would ask at the showroom, on one sheet.'}</p>
        </div>
        <dl className="specs__table">
          {SPECS.map((s) => (
            <div className="specs__row" key={s.label}>
              <span className="specs__line" aria-hidden="true" />
              <dt className="specs__label">
                {s.label}
                {s.note && <small>{s.note}</small>}
              </dt>
              <dd className={`specs__value${s.text ? ' specs__value--text' : ''}`}>
                {s.prefix && <span className="specs__prefix">{s.prefix} </span>}
                {s.text ?? (
                  <>
                    <span data-count={s.value} data-decimals={decimalsOf(s.value)}>{Number(s.value).toFixed(decimalsOf(s.value))}</span>
                    <span className="specs__unit">{s.unit}</span>
                  </>
                )}
              </dd>
            </div>
          ))}
          {bike.colors.length > 0 && (
            <div className="specs__row specs__colors">
              <span className="specs__line" aria-hidden="true" />
              <dt className="specs__label">
                Colours
                <small>{bike.colors.map((c) => c.name).join(', ')}</small>
              </dt>
              <dd className="specs__value specs__swatches">
                {bike.colors.map((c) => <span key={c.name} className="specs__swatch" style={swatchStyle(c)} title={c.name} />)}
              </dd>
            </div>
          )}
        </dl>
      </div>
    </section>
  );
}
