import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { startSmoothScroll, scrollToTop } from './lib/scroll.js';
import { ScrollTrigger } from './lib/motion.js';
import { matchRoute, navigate, usePath } from './lib/router.js';
import { getBikes } from './lib/api.js';
import { coverImage } from './lib/bikes.js';
import { setPageMeta, HOME_TITLE, homeDescription, homeJsonLd } from './lib/seo.js';
import Loader from './components/Loader.jsx';
import Cursor from './components/Cursor.jsx';
import Nav from './components/Nav.jsx';
import Picker from './components/Picker.jsx';
import Footer from './components/Footer.jsx';
import BikePage from './pages/BikePage.jsx';

const Admin = lazy(() => import('./pages/AdminGate.jsx'));

function Missing() {
  return (
    <main className="missing wrap">
      <h1>Not here</h1>
      <p className="lede">That model doesn't exist, or it has been taken off the site.</p>
      <button className="btn btn--gold" onClick={() => navigate('/')}>See all models</button>
    </main>
  );
}

function Site({ route, path }) {
  const [bikes, setBikes] = useState(null);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);

  const load = useCallback(() => {
    setError('');
    getBikes().then(setBikes).catch((e) => setError(e.error));
  }, []);

  useEffect(() => {
    // Always start at the top so the intro sequence is seen.
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    load();
    return startSmoothScroll();
  }, [load]);

  useEffect(() => {
    document.body.classList.toggle('is-loading', !ready);
    if (ready) requestAnimationFrame(() => ScrollTrigger.refresh());
  }, [ready]);

  useLayoutEffect(() => {
    scrollToTop();
    if (route.page === 'missing') setPageMeta({ title: 'Page not found | Voltshark', description: 'That page does not exist.', path: path, noindex: true });
  }, [path, route.page]);

  const bike = route.page === 'bike' ? bikes?.find((b) => b.slug === route.slug) : null;

  useEffect(() => {
    if (route.page === 'picker') setPageMeta({ title: HOME_TITLE, description: homeDescription(bikes ?? []), path: '/', jsonLd: bikes ? homeJsonLd(bikes) : null });
  }, [route.page, bikes]);
  useEffect(() => {
    if (route.page === 'bike' && bikes && !bike) setPageMeta({ title: 'Model not found | Voltshark', description: 'That model does not exist.', path, noindex: true });
  }, [route.page, bikes, bike, path]);

  // The loader waits for the images the first screen needs.
  const assets = useMemo(() => {
    if (!bikes) return null;
    if (bike) return [coverImage(bike)?.url];
    return bikes.slice(0, 3).map((b) => coverImage(b)?.url);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bikes]);

  let page = null;
  if (bikes) {
    if (route.page === 'picker') page = <main><Picker bikes={bikes} ready={ready} /></main>;
    else if (bike) page = <BikePage key={bike.slug} bike={bike} bikes={bikes} ready={ready} />;
    else page = <Missing />;
  }

  return (
    <>
      {!ready && <Loader assets={assets} error={error} onRetry={load} onDone={() => setReady(true)} />}
      <Cursor />
      <Nav bikes={bikes ?? []} bike={bike} />
      {page}
      <Footer />
    </>
  );
}

export default function App() {
  const path = usePath();
  const route = matchRoute(path);

  if (route.page === 'admin') {
    return (
      <Suspense fallback={null}>
        <Admin />
      </Suspense>
    );
  }
  return <Site route={route} path={path} />;
}
