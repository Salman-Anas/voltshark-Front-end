import { useEffect, useId, useRef, useState } from 'react';
import { gsap, prefersReducedMotion } from '../lib/motion.js';
import { stopScroll, resumeScroll } from '../lib/scroll.js';
import { placeOrder } from '../lib/api.js';
import { formatPrice, OPTION_LABELS, swatchStyle } from '../lib/bikes.js';
import './OrderDialog.css';

const EMPTY = { name: '', phone: '', email: '', quantity: 1, city: '', address: '' };
const MAX_ADVANCE_QTY = 20;

// Opens the order form from anywhere on the page: openOrder({ option, color }).
export function openOrder(detail) {
  window.dispatchEvent(new CustomEvent('vs:order', { detail }));
}

function optionInfo(bike, option) {
  if (option === 'in-stock') return { price: bike.inStock.price || bike.price, max: bike.inStock.qty, percent: 0 };
  if (option === 'production') return { price: bike.production.price || bike.price, max: bike.production.qty, percent: 0 };
  return { price: bike.advanceBooking.price || bike.price, max: MAX_ADVANCE_QTY, percent: bike.advanceBooking.percent };
}

function validate(v, max) {
  const e = {};
  if (!v.name.trim()) e.name = 'Enter your full name';
  if (!/^03\d{9}$/.test(v.phone)) e.phone = 'Enter an 11-digit number starting with 03';
  if (!v.email.trim()) e.email = 'Enter your email address';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = 'Enter a valid email address';
  if (!(v.quantity >= 1)) e.quantity = 'Enter a quantity of 1 or more';
  else if (v.quantity > max) e.quantity = `Only ${max} available`;
  if (!v.city.trim()) e.city = 'Enter your city';
  return e;
}

function Success({ result, onClose }) {
  const root = useRef(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap
        .timeline()
        .from('.order-done__badge', { scale: 0, rotation: -90, duration: 0.7, ease: 'back.out(2.2)' })
        .fromTo('.order-done__bolt', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.6, ease: 'power2.inOut' }, 0.25)
        .to('.order-done__bolt', { fill: 'var(--strip)', duration: 0.3 }, 0.8)
        .fromTo('.order-done__ring', { scale: 0.6, autoAlpha: 1 }, { scale: 2.4, autoAlpha: 0, duration: 1.2, stagger: 0.25, ease: 'expo.out' }, 0.5)
        .fromTo(
          '.order-done__spark',
          { x: 0, y: 0, scale: 1, autoAlpha: 1 },
          {
            x: (i) => Math.cos((i / 12) * Math.PI * 2) * gsap.utils.random(90, 150),
            y: (i) => Math.sin((i / 12) * Math.PI * 2) * gsap.utils.random(90, 150),
            scale: 0,
            autoAlpha: 0,
            duration: 1,
            ease: 'expo.out',
          },
          0.55
        )
        .from('.order-done__text > *', { y: 24, autoAlpha: 0, stagger: 0.08, duration: 0.6, ease: 'power3.out' }, 0.6);
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div className="order-done" ref={root} role="status">
      <div className="order-done__burst" aria-hidden="true">
        <span className="order-done__ring" />
        <span className="order-done__ring" />
        {Array.from({ length: 12 }, (_, i) => <span className="order-done__spark" key={i} />)}
        <span className="order-done__badge">
          <svg viewBox="0 0 24 24"><path className="order-done__bolt" pathLength="1" d="M13.5 2 4 14h6.5L9 22l11-13h-7z" /></svg>
        </span>
      </div>
      <div className="order-done__text">
        <h2>Request received</h2>
        <p>
          Thanks, {result.name.split(' ')[0]}. We have received your request for {result.quantity} × Voltshark {result.model}, and our
          team will contact you soon on <strong>{result.phone}</strong>.
        </p>
        <p className="order-done__ref">Your reference: <strong>#{result.ref}</strong></p>
        <button type="button" className="btn btn--gold" onClick={onClose}>Done</button>
      </div>
    </div>
  );
}

export default function OrderDialog({ bike }) {
  const id = useId();
  const dialog = useRef(null);
  const opener = useRef(null);
  const [order, setOrder] = useState({ option: 'in-stock', color: '' });
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | sending | done | error
  const [message, setMessage] = useState('');
  const [result, setResult] = useState(null);

  const { price, max, percent } = optionInfo(bike, order.option);
  const total = price * (values.quantity || 0);
  const advance = Math.round((total * percent) / 100);
  const color = bike.colors.find((c) => c.name === order.color);

  useEffect(() => {
    const onOrder = (e) => {
      opener.current = document.activeElement;
      setOrder({ option: e.detail.option, color: e.detail.color ?? '' });
      setValues((v) => ({ ...v, quantity: 1 }));
      setErrors({});
      setMessage('');
      setStatus('idle');
      const el = dialog.current;
      el.showModal();
      stopScroll();
      document.documentElement.classList.add('has-dialog');
      if (!prefersReducedMotion()) {
        gsap.fromTo(el, { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'expo.out' });
        gsap.from(el.querySelectorAll('.order__row'), { y: 16, autoAlpha: 0, stagger: 0.04, duration: 0.4, ease: 'power3.out', delay: 0.1 });
      }
    };
    window.addEventListener('vs:order', onOrder);
    return () => window.removeEventListener('vs:order', onOrder);
  }, []);

  const close = () => {
    const el = dialog.current;
    if (!el.open) return;
    const finish = () => {
      el.close();
      resumeScroll();
      document.documentElement.classList.remove('has-dialog');
      opener.current?.focus?.();
      if (status === 'done') {
        setValues(EMPTY);
        setStatus('idle');
      }
    };
    if (prefersReducedMotion()) return finish();
    gsap.to(el, { autoAlpha: 0, y: 40, duration: 0.3, ease: 'power2.in', onComplete: finish });
  };

  const set = (k) => (e) => {
    let v = e.target.value;
    if (k === 'phone') v = v.replace(/\D/g, '').slice(0, 11);
    setValues((s) => ({ ...s, [k]: v }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };
  const setQty = (q) => {
    const n = Math.max(1, Math.min(max, Number.isNaN(q) ? 1 : q));
    setValues((s) => ({ ...s, quantity: n }));
    if (errors.quantity) setErrors((er) => ({ ...er, quantity: undefined }));
  };

  async function submit(e) {
    e.preventDefault();
    const found = validate(values, max);
    setErrors(found);
    if (Object.keys(found).length) {
      dialog.current.querySelector(`[name="${Object.keys(found)[0]}"]`)?.focus();
      return;
    }
    setStatus('sending');
    setMessage('');
    try {
      const res = await placeOrder({ ...values, bike: bike.slug, option: order.option, color: order.color });
      setResult(res);
      setStatus('done');
    } catch (err) {
      setErrors(err.fields ?? {});
      setMessage(err.error);
      setStatus('error');
    }
  }

  const field = (k) => ({
    id: `${id}-${k}`,
    name: k,
    value: values[k],
    onChange: set(k),
    'aria-invalid': errors[k] ? 'true' : undefined,
    'aria-describedby': errors[k] ? `${id}-${k}-err` : undefined,
  });
  const err = (k) => errors[k] && <span className="field__error" id={`${id}-${k}-err`}>{errors[k]}</span>;

  return (
    <dialog
      className="order"
      ref={dialog}
      aria-labelledby={`${id}-title`}
      data-lenis-prevent
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => e.target === dialog.current && close()}
    >
      <div className="order__panel">
        <button type="button" className="order__close" onClick={close} aria-label="Close">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>

        {status === 'done' && result ? (
          <Success result={result} onClose={close} />
        ) : (
          <>
            <header className="order__head">
              <p className="eyebrow">{OPTION_LABELS[order.option]}</p>
              <h2 id={`${id}-title`}>Order your {bike.name}</h2>
              <p className="order__summary">
                {color && (
                  <span className="order__color">
                    <span style={swatchStyle(color)} aria-hidden="true" />
                    {color.name}
                  </span>
                )}
                <span>{formatPrice(price)} each</span>
                {percent > 0 && <span>{percent}% in advance</span>}
              </p>
            </header>

            <form className="order__form" onSubmit={submit} noValidate>
              <div className="field order__row order__wide">
                <label htmlFor={`${id}-name`}>Full name</label>
                <input {...field('name')} autoComplete="name" />
                {err('name')}
              </div>
              <div className="field order__row">
                <label htmlFor={`${id}-phone`}>Phone number</label>
                <input {...field('phone')} type="tel" inputMode="numeric" autoComplete="tel" placeholder="03XXXXXXXXX" />
                {err('phone')}
              </div>
              <div className="field order__row">
                <label htmlFor={`${id}-email`}>Email</label>
                <input {...field('email')} type="email" autoComplete="email" placeholder="you@example.com" />
                {err('email')}
              </div>
              <div className="field order__row">
                <label htmlFor={`${id}-quantity`}>Quantity</label>
                <div className="order__qty">
                  <button type="button" onClick={() => setQty(values.quantity - 1)} disabled={values.quantity <= 1} aria-label="One fewer">−</button>
                  <input {...field('quantity')} type="number" inputMode="numeric" min="1" max={max} onChange={(e) => setQty(parseInt(e.target.value, 10))} />
                  <button type="button" onClick={() => setQty(values.quantity + 1)} disabled={values.quantity >= max} aria-label="One more">+</button>
                </div>
                {err('quantity') || <span className="order__hint">{order.option === 'advance-booking' ? `Up to ${max}` : `${max} available`}</span>}
              </div>
              <div className="field order__row">
                <span className="order__label" id={`${id}-price`}>Price</span>
                <output className="order__price" aria-labelledby={`${id}-price`}>
                  <strong>{formatPrice(total)}</strong>
                  {values.quantity > 1 && <small>{values.quantity} × {formatPrice(price)}</small>}
                  {percent > 0 && <small className="order__advance">Advance ({percent}%): {formatPrice(advance)}</small>}
                </output>
              </div>
              <div className="field order__row order__wide">
                <label htmlFor={`${id}-city`}>City</label>
                <input {...field('city')} autoComplete="address-level2" />
                {err('city')}
              </div>
              <div className="field order__row order__wide">
                <label htmlFor={`${id}-address`}>Address (optional)</label>
                <textarea {...field('address')} autoComplete="street-address" maxLength={300} rows={2} />
                {err('address')}
              </div>
              <div className="order__wide order__submit order__row">
                <button className={`btn btn--gold${status === 'sending' ? ' is-sending' : ''}`} type="submit" disabled={status === 'sending'}>
                  <span className="order__charge" aria-hidden="true" />
                  {status === 'sending' ? 'Sending…' : 'Send request'}
                </button>
                <p className="order__note">Nothing is charged online. Our team will call you to confirm.</p>
                <p className="order__msg" role="alert">{status === 'error' && message}</p>
              </div>
            </form>
          </>
        )}
      </div>
    </dialog>
  );
}
