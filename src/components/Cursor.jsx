import { useEffect, useRef } from 'react';
import { gsap, isFinePointer } from '../lib/motion.js';
import './Cursor.css';

const INTERACTIVE = 'a, button, input, select, textarea, label, [data-cursor]';

export default function Cursor() {
  const dot = useRef(null);
  const ring = useRef(null);

  useEffect(() => {
    if (!isFinePointer()) return;
    document.documentElement.classList.add('has-cursor');
    const dx = gsap.quickTo(dot.current, 'x', { duration: 0.08 });
    const dy = gsap.quickTo(dot.current, 'y', { duration: 0.08 });
    const rx = gsap.quickTo(ring.current, 'x', { duration: 0.45, ease: 'power3' });
    const ry = gsap.quickTo(ring.current, 'y', { duration: 0.45, ease: 'power3' });

    const move = (e) => {
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
      const hit = e.target.closest?.(INTERACTIVE);
      ring.current.classList.toggle('is-hover', !!hit);
      ring.current.dataset.label = hit?.dataset.cursor ?? '';
    };
    const leave = () => gsap.to([dot.current, ring.current], { autoAlpha: 0, duration: 0.2 });
    const enter = () => gsap.to([dot.current, ring.current], { autoAlpha: 1, duration: 0.2 });

    window.addEventListener('pointermove', move);
    document.addEventListener('pointerleave', leave);
    document.addEventListener('pointerenter', enter);
    return () => {
      window.removeEventListener('pointermove', move);
      document.removeEventListener('pointerleave', leave);
      document.removeEventListener('pointerenter', enter);
      document.documentElement.classList.remove('has-cursor');
    };
  }, []);

  return (
    <>
      <div className="cursor-ring" ref={ring} aria-hidden="true" />
      <div className="cursor-dot" ref={dot} aria-hidden="true" />
    </>
  );
}
