import { gsap, prefersReducedMotion } from './motion.js';
import { navigate } from './router.js';

let busy = false;

// Browsers pause animations in hidden tabs. If a transition hasn't finished in time, jump to its end
// (which still runs the navigation and removes the overlay) so the page never stays covered.
function failsafe(tl, ms = 3000) {
  const id = setTimeout(() => tl.progress(1), ms);
  tl.eventCallback('onComplete', ((done) => () => {
    clearTimeout(id);
    done?.();
  })(tl.eventCallback('onComplete')));
  return tl;
}

function overlay(className, html = '') {
  const el = document.createElement('div');
  el.className = className;
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = html;
  document.body.append(el);
  return el;
}

const BOLT = '<svg viewBox="0 0 24 24"><path d="M13.5 2 4 14h6.5L9 22l11-13h-7z"/></svg>';

// A black curtain with a gold leading edge sweeps up, the page changes behind it, then it lifts away.
export function curtainTo(to) {
  if (busy || to === window.location.pathname) return;
  if (prefersReducedMotion() || document.hidden) return navigate(to);
  busy = true;
  const el = overlay('curtain', `<span class="curtain__edge"></span>${BOLT}`);
  failsafe(gsap
    .timeline({ onComplete: () => { el.remove(); busy = false; } })
    .fromTo(el, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 0.6, ease: 'expo.inOut' })
    .from(el.querySelector('svg'), { scale: 0.4, autoAlpha: 0, duration: 0.35, ease: 'back.out(3)' }, 0.35)
    .add(() => navigate(to))
    .to(el, { clipPath: 'inset(0 0 100% 0)', duration: 0.75, ease: 'expo.inOut' }, '+=0.2'));
}

// The tapped photo grows to fill the screen, then fades into the next page's hero.
export function expandTo(to, from) {
  if (busy) return;
  const img = from?.querySelector('img');
  if (!img || prefersReducedMotion() || document.hidden) return curtainTo(to);
  busy = true;
  const r = from.getBoundingClientRect();
  const el = overlay('expand');
  el.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
  gsap.set(el, { top: r.top, left: r.left, width: r.width, height: r.height, borderRadius: getComputedStyle(from).borderRadius });
  failsafe(gsap
    .timeline({ onComplete: () => { el.remove(); busy = false; } })
    .to(el, { top: 0, left: 0, width: window.innerWidth, height: window.innerHeight, borderRadius: 0, duration: 0.8, ease: 'expo.inOut' })
    .to(el, { filter: 'brightness(0.25) saturate(0.5)', duration: 0.35, ease: 'power2.in' }, '-=0.3')
    .add(() => navigate(to))
    .to(el, { autoAlpha: 0, duration: 0.7, ease: 'power2.out' }, '+=0.1'), 3500);
}
