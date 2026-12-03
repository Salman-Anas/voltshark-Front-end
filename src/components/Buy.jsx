import { useRef, useState } from 'react';
import { gsap, useGSAP } from '../lib/motion.js';
import { formatDate, formatPrice, swatchStyle } from '../lib/bikes.js';
import { assetUrl } from '../lib/api.js';
import { countUp } from './Picker.jsx';
import { openOrder } from './OrderDialog.jsx';
import './Buy.css';

const DAY = 24 * 60 * 60 * 1000;

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
);
const ICONS = {
  'in-stock': 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',
  production: 'M3 21V10l6 4V10l6 4V6l6 4v11zM7 17h2M12 17h2M17 17h2',
  'advance-booking': 'M4 5h16v15H4zM4 10h16M9 3v4M15 3v4M9 15l2 2 4-4',
};

function optionsFor(bike) {
  const { inStock, production, advanceBooking } = bike;
  const days = production.edd ? Math.ceil((new Date(production.edd) - Date.now()) / DAY) : null;
  return [
    (inStock.qty > 0 || inStock.price > 0) && {
      id: 'in-stock',
      title: 'In stock',
      count: inStock.qty,
      countLabel: inStock.qty === 1 ? 'bike ready to ride home' : 'bikes ready to ride home',
      price: inStock.price,
      soldOut: inStock.qty === 0,
      low: inStock.qty > 0 && inStock.qty <= 3,
      cta: 'Buy from stock',
      rows: [['Delivery', 'Ready now']],
    },
    production.qty > 0 && {
      id: 'production',
      title: 'Under production',
      count: production.qty,
      countLabel: production.qty === 1 ? 'bike being built' : 'bikes being built',
      price: production.price,
      days,
      cta: 'Pre-order',
      rows: [['Expected delivery', production.edd ? formatDate(production.edd) : 'To be confirmed']],
    },
    advanceBooking.enabled && {
      id: 'advance-booking',
      title: 'Advance booking',
      count: advanceBooking.percent > 0 ? advanceBooking.percent : undefined,
      suffix: '%',
      countLabel: 'paid in advance',
      price: advanceBooking.price,
      condition: advanceBooking.condition,
      cta: 'Book in advance',
      rows:
        advanceBooking.percent > 0 && (advanceBooking.price || bike.price) > 0
          ? [['Advance per bike', formatPrice(Math.round(((advanceBooking.price || bike.price) * advanceBooking.percent) / 100))]]
          : [],
    },
  ].filter(Boolean);
}

export default function Buy({ bike }) {
  const root = useRef(null);
  const [color, setColor] = useState(bike.colors[0]?.name ?? '');
  const options = optionsFor(bike);
  const colorPhotos = bike.colors.filter((c) => c.image);
  const shownPhoto = colorPhotos.find((c) => c.name === color) ?? colorPhotos[0];

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const cards = root.current.querySelector('.buy__cards');
        if (cards) {
          const tl = gsap.timeline({ scrollTrigger: { trigger: cards, start: 'top 80%' } });
          tl.from('.buy__card', { y: 80, autoAlpha: 0, rotationX: -12, transformPerspective: 900, duration: 1, stagger: 0.12, ease: 'expo.out' })
            .from('.buy__days-fill', { scaleX: 0, duration: 1.4, ease: 'expo.out' }, 0.4)
            .add(() => root.current?.classList.add('is-lit'), 0.6);
          countUp(tl, cards, 0.3, 1.2);
        }
        if (root.current.querySelector('.buy__preview')) {
          gsap.from('.buy__preview', { y: 60, autoAlpha: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.buy__preview', start: 'top 85%' } });
        }
        if (root.current.querySelector('.buy__swatch')) gsap.from('.buy__swatch', { y: 20, autoAlpha: 0, stagger: 0.06, duration: 0.6, ease: 'back.out(2)', scrollTrigger: { trigger: '.buy__colors', start: 'top 90%' } });
      });
      mm.add('(prefers-reduced-motion: reduce)', () => root.current.classList.add('is-lit'));
      return () => mm.revert();
    },
    { scope: root, dependencies: [bike._id] }
  );

  return (
    <section className="buy" id="buy" ref={root} aria-labelledby="buy-title">
      <div className="wrap">
        <div className="buy__head">
          <div>
            <h2 id="buy-title">Get your {bike.name}</h2>
            <p className="buy__price">{formatPrice(bike.price)}</p>
          </div>
          {bike.colors.length > 0 && (
            <div className="buy__colors">
              <p className="buy__colors-label">
                Colour: <strong>{color}</strong>
              </p>
              <div className="buy__swatches" role="radiogroup" aria-label="Colour">
                {bike.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    role="radio"
                    aria-checked={color === c.name}
                    aria-label={c.name}
                    className={`buy__swatch${color === c.name ? ' is-on' : ''}`}
                    style={swatchStyle(c)}
                    onClick={() => setColor(c.name)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {shownPhoto && (
          <figure className="buy__preview">
            {colorPhotos.map((c) => (
              <img
                key={c.name}
                src={assetUrl(c.image)}
                alt={`Voltshark ${bike.name} in ${c.name.toLowerCase()}`}
                className={c === shownPhoto ? 'is-on' : ''}
                loading="lazy"
                draggable="false"
              />
            ))}
            <figcaption>
              <span className="buy__preview-dot" style={swatchStyle(shownPhoto)} aria-hidden="true" />
              {shownPhoto.name}
            </figcaption>
          </figure>
        )}

        {options.length ? (
          <div className="buy__cards" style={{ '--n': options.length }}>
            {options.map((o) => (
              <article key={o.id} className={`buy__card${o.soldOut ? ' is-out' : ''}`}>
                <header className="buy__card-head">
                  <span className="buy__icon"><Icon d={ICONS[o.id]} /></span>
                  <h3>{o.title}</h3>
                  {o.low && <span className="buy__low">Only {o.count} left</span>}
                  {o.soldOut && <span className="buy__low">Sold out</span>}
                </header>

                {o.count !== undefined && (
                  <p className="buy__count">
                    <span><span data-count={o.count}>{o.count}</span>{o.suffix}</span>
                    <small>{o.countLabel}</small>
                  </p>
                )}

                {o.days !== undefined && o.days !== null && (
                  <div className="buy__days">
                    <p>{o.days > 0 ? <><strong>{o.days}</strong> {o.days === 1 ? 'day' : 'days'} to go</> : 'Arriving now'}</p>
                    <span className="buy__days-track"><span className="buy__days-fill" style={{ transform: `scaleX(${Math.min(1, Math.max(0.06, 1 - o.days / 120))})` }} /></span>
                  </div>
                )}

                {o.condition && <p className="buy__condition">{o.condition}</p>}

                <dl className="buy__rows">
                  {o.rows.map(([k, v]) => (
                    <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
                  ))}
                  <div className="buy__row-price">
                    <dt>Price</dt>
                    <dd>
                      <span className="buy__amount">{formatPrice(o.price)}</span>
                      {bike.price > 0 && o.price > 0 && o.price < bike.price && <span className="buy__save">Save {formatPrice(bike.price - o.price)}</span>}
                    </dd>
                  </div>
                </dl>

                <button type="button" className="btn btn--gold buy__cta" disabled={o.soldOut} onClick={() => openOrder({ option: o.id, color })}>
                  {o.soldOut ? 'Sold out' : o.cta}
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className="buy__empty">
            <p>The {bike.name} is not on sale yet. Check back soon, or contact us below and we'll let you know when bookings open.</p>
          </div>
        )}
      </div>
    </section>
  );
}
