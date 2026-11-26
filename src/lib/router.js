import { useSyncExternalStore } from 'react';

// A tiny history router: three page types don't need a routing library.
const listeners = new Set();
const notify = () => listeners.forEach((l) => l());

if (typeof window !== 'undefined') window.addEventListener('popstate', notify);

const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const usePath = () => useSyncExternalStore(subscribe, () => window.location.pathname);

export function navigate(to, { replace = false } = {}) {
  if (to === window.location.pathname) return;
  history[replace ? 'replaceState' : 'pushState'](null, '', to);
  notify();
}

export function matchRoute(path) {
  const clean = path.replace(/\/+$/, '') || '/';
  if (clean === '/') return { page: 'picker' };
  if (clean === '/admin') return { page: 'admin' };
  const m = clean.match(/^\/bikes\/([a-z0-9-]+)$/);
  if (m) return { page: 'bike', slug: m[1] };
  return { page: 'missing' };
}

export const bikePath = (slug) => `/bikes/${slug}`;
