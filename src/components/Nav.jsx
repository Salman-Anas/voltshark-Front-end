import { useEffect, useRef, useState } from 'react';
import { scrollToTarget, stopScroll, resumeScroll } from '../lib/scroll.js';
import { bikePath } from '../lib/router.js';
import { curtainTo } from '../lib/transition.js';
import { coverImage } from '../lib/bikes.js';
import Logo from './Logo.jsx';
import './Nav.css';

function linksFor(bike) {
  if (!bike) return [{ href: '#compare', label: 'Compare' }];
  return [
    { href: '#ride', label: 'Ride' },
    bike.images.some((i) => i.title) && { href: '#walk-around', label: 'The bike' },
    { href: '#specs', label: 'Specs' },
  ].filter(Boolean);
}

export default function Nav({ bikes = [], bike }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [models, setModels] = useState(false);
  const menu = useRef(null);
  const LINKS = linksFor(bike);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (open) stopScroll(); else resumeScroll();
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      setModels(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    if (!models) return;
    const away = (e) => !menu.current?.contains(e.target) && setModels(false);
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [models]);

  const go = (e, href) => {
    e.preventDefault();
    setOpen(false);
    scrollToTarget(href);
  };
  const to = (e, path) => {
    e.preventDefault();
    setOpen(false);
    setModels(false);
    curtainTo(path);
  };

  return (
    <header className={`nav${scrolled ? ' is-scrolled' : ''}${open ? ' is-open' : ''}`}>
      <div className="nav__bar">
        <a href="/" className="nav__logo" onClick={(e) => (bike ? to(e, '/') : go(e, '#top'))} aria-label={bike ? 'Voltshark, all models' : 'Voltshark, back to top'}>
          <Logo />
        </a>

        {bikes.length > 0 && (
          <div className="nav__models" ref={menu}>
            <button className="nav__switch" aria-expanded={models} aria-controls="model-menu" onClick={() => setModels((m) => !m)}>
              {bike ? bike.name : 'Models'}
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
            </button>
            <div className="nav__menu" id="model-menu" hidden={!models}>
              {bikes.map((b) => {
                const cover = coverImage(b);
                return (
                  <a key={b._id} href={bikePath(b.slug)} onClick={(e) => to(e, bikePath(b.slug))} aria-current={b.slug === bike?.slug ? 'page' : undefined}>
                    <span className="nav__thumb">{cover ? <img src={cover.url} alt="" /> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 2 4 14h6.5L9 22l11-13h-7z" /></svg>}</span>
                    <span className="nav__model-name">{b.name}<small>{b.topSpeed} km/h · {b.mileage} km</small></span>
                  </a>
                );
              })}
              <a href="/" className="nav__all" onClick={(e) => to(e, '/')}>All models and comparison</a>
            </div>
          </div>
        )}

        <nav className="nav__links" aria-label="Main">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} onClick={(e) => go(e, l.href)}>{l.label}</a>
          ))}
        </nav>
        {bike && <a href="#buy" className="btn btn--gold nav__cta" onClick={(e) => go(e, '#buy')}>Order now</a>}
        <button
          className="nav__toggle"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((o) => !o)}
        >
          <span /><span />
        </button>
      </div>
      <nav id="mobile-menu" className="nav__sheet" aria-label="Mobile" hidden={!open}>
        {[...LINKS, ...(bike ? [{ href: '#buy', label: 'Order now' }] : [])].map((l) => (
          <a key={l.href} href={l.href} onClick={(e) => go(e, l.href)}>{l.label}</a>
        ))}
        {bikes.length > 0 && (
          <div className="nav__sheet-models">
            <p>Models</p>
            {bikes.map((b) => (
              <a key={b._id} href={bikePath(b.slug)} onClick={(e) => to(e, bikePath(b.slug))} aria-current={b.slug === bike?.slug ? 'page' : undefined}>
                {b.name}
              </a>
            ))}
            {bike && <a href="/" onClick={(e) => to(e, '/')}>All models</a>}
          </div>
        )}
      </nav>
    </header>
  );
}
