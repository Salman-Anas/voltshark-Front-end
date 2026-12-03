import { useRef } from 'react';
import { gsap, useGSAP } from '../lib/motion.js';
import { CONTACT } from '../data/site.js';
import Logo from './Logo.jsx';
import './Footer.css';

const SLOGAN = 'Ride more';

export default function Footer() {
  const root = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.footer__char', {
          yPercent: 100,
          stagger: 0.05,
          duration: 1,
          ease: 'expo.out',
          scrollTrigger: { trigger: root.current, start: 'top 65%' },
        });
      });
      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <footer className="footer" ref={root}>
      <div className="wrap footer__top">
        <div className="footer__news">
          <h3>Questions about a bike?</h3>
          <p>Call or message us and we'll help you pick the right Voltshark for your daily ride.</p>
        </div>

        <div className="footer__cols">
          <div>
            <h4>Contact</h4>
            <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
            <a href={`tel:${CONTACT.phone.replace(/\s/g, '')}`}>{CONTACT.phone}</a>
          </div>
          <div>
            <h4>Follow</h4>
            {CONTACT.socials.map((s) => <a key={s.label} href={s.href}>{s.label}</a>)}
          </div>
        </div>
      </div>

      <div className="footer__slogan" aria-label={SLOGAN}>
        {SLOGAN.split('').map((c, i) => (
          <span className="footer__mask" key={i} aria-hidden="true">
            <span className="footer__char">{c === ' ' ? ' ' : c}</span>
          </span>
        ))}
      </div>

      <div className="wrap footer__bottom">
        <Logo />
        <p>© {new Date().getFullYear()} Voltshark (Volt Shark) electric motorcycles, Pakistan · voltsharkofficial.com</p>
      </div>
    </footer>
  );
}
