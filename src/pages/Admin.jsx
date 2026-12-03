import { useEffect, useMemo, useRef, useState } from 'react';
import { admin, assetUrl } from '../lib/api.js';
import { bikePath } from '../lib/router.js';
import { decimalsOf, formatHours, formatPrice } from '../lib/bikes.js';
import { MiniGauge, BikeSilhouette } from '../components/Gauge.jsx';
import Logo from '../components/Logo.jsx';
import AdminForms from './AdminForms.jsx';
import './Admin.css';

const KINDS = [
  { value: 'photo', label: 'Photo' },
  { value: 'battery', label: 'Battery close-up' },
  { value: 'motor', label: 'Motor close-up' },
];

const BLANK = {
  slug: '',
  name: '',
  tagline: '',
  description: '',
  topSpeed: '',
  mileage: '',
  chargeTime: '',
  battery: '',
  motor: '',
  price: '',
  colors: [],
  inStock: { qty: 0, price: '' },
  production: { qty: 0, price: '', edd: '' },
  advanceBooking: { enabled: false, price: '', percent: '', condition: '' },
  images: [],
  anatomy: { image: '', hotspots: [] },
};

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
const num = (v, fallback = 0) => (v === '' || v === null || v === undefined ? fallback : Number(v));

function toDraft(bike) {
  const d = structuredClone({ ...BLANK, ...bike });
  d.production = { ...BLANK.production, ...bike.production, edd: bike.production?.edd ? bike.production.edd.slice(0, 10) : '' };
  d.inStock = { ...BLANK.inStock, ...bike.inStock };
  d.advanceBooking = { ...BLANK.advanceBooking, ...bike.advanceBooking };
  d.anatomy = { ...BLANK.anatomy, ...bike.anatomy };
  return d;
}

function fromDraft(d) {
  // Drop server-managed fields and any old ones the form no longer edits.
  const { _id, __v, createdAt, updatedAt, order, published, provisional, regenBraking, ...rest } = d;
  return {
    ...rest,
    topSpeed: num(d.topSpeed, null),
    mileage: num(d.mileage, null),
    chargeTime: num(d.chargeTime, null),
    price: num(d.price),
    inStock: { qty: num(d.inStock.qty), price: num(d.inStock.price) },
    production: { qty: num(d.production.qty), price: num(d.production.price), edd: d.production.edd || null },
    advanceBooking: { ...d.advanceBooking, price: num(d.advanceBooking.price), percent: num(d.advanceBooking.percent) },
    anatomy: { image: d.anatomy.image, hotspots: d.anatomy.image ? d.anatomy.hotspots : [] },
  };
}

// Immutable set by dotted path: set(obj, 'inStock.qty', 3)
function setIn(obj, path, value) {
  const [k, ...rest] = path.split('.');
  const copy = Array.isArray(obj) ? [...obj] : { ...obj };
  copy[k] = rest.length ? setIn(obj[k], rest.join('.'), value) : value;
  return copy;
}

const getIn = (obj, path) => path.split('.').reduce((o, k) => o?.[k], obj);

function Field({ label, hint, error, wide, children }) {
  return (
    <div className={`afield${wide ? ' afield--wide' : ''}`}>
      <label>
        <span className="afield__label">{label}</span>
        {children}
      </label>
      {hint && !error && <small className="afield__hint">{hint}</small>}
      {error && <small className="afield__error">{error}</small>}
    </div>
  );
}

function Toggle({ label, hint, checked, onChange }) {
  return (
    <label className="atoggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="atoggle__switch" aria-hidden="true" />
      <span className="atoggle__text">
        {label}
        {hint && <small>{hint}</small>}
      </span>
    </label>
  );
}

function Card({ title, intro, children, aside }) {
  return (
    <section className="acard">
      <header className="acard__head">
        <div>
          <h2>{title}</h2>
          {intro && <p>{intro}</p>}
        </div>
        {aside}
      </header>
      {children}
    </section>
  );
}

function HotspotEditor({ draft, set }) {
  const [selected, setSelected] = useState(null);
  const { image, hotspots } = draft.anatomy;
  const photos = draft.images;

  const place = (e) => {
    const b = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - b.left) / b.width) * 1000) / 10;
    const y = Math.round(((e.clientY - b.top) / b.height) * 1000) / 10;
    if (selected !== null && hotspots[selected]) {
      set(`anatomy.hotspots.${selected}`, { ...hotspots[selected], x, y });
    } else {
      set('anatomy.hotspots', [...hotspots, { x, y, title: '', body: '' }]);
      setSelected(hotspots.length);
    }
  };

  return (
    <Card
      title="Parts on the bike"
      intro="Pick a side photo, then click it to drop a point. Select a point below and click the photo again to move it. Shown in the “Every part, up close” section."
    >
      <Field label="Photo for the hotspots" wide>
        <select value={image} onChange={(e) => { set('anatomy.image', e.target.value); setSelected(null); }}>
          <option value="">No hotspot section</option>
          {photos.map((p, i) => (
            <option key={`${p.url}-${i}`} value={p.url}>{p.title || `Photo ${i + 1}`} ({p.url.split('/').pop()})</option>
          ))}
        </select>
      </Field>

      {image && (
        <div className="ahot">
          <div className="ahot__figure" onClick={place} role="presentation">
            <img src={assetUrl(image)} alt="" draggable="false" />
            {hotspots.map((h, i) => (
              <button
                key={i}
                type="button"
                className={`ahot__dot${i === selected ? ' is-on' : ''}`}
                style={{ left: `${h.x}%`, top: `${h.y}%` }}
                onClick={(e) => { e.stopPropagation(); setSelected(i === selected ? null : i); }}
                aria-label={`Point ${i + 1}: ${h.title || 'untitled'}`}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <p className="ahot__tip">
            {selected !== null ? `Click the photo to move point ${selected + 1}, or click the point again to deselect it.` : 'Click anywhere on the photo to add a point.'}
          </p>
          <ol className="ahot__list">
            {hotspots.map((h, i) => (
              <li key={i} className={i === selected ? 'is-on' : ''} onFocusCapture={() => setSelected(i)}>
                <span className="ahot__num">{i + 1}</span>
                <div className="ahot__fields">
                  <input value={h.title} placeholder="Title, e.g. Hub motor" maxLength={60} onChange={(e) => set(`anatomy.hotspots.${i}.title`, e.target.value)} aria-label={`Point ${i + 1} title`} />
                  <textarea value={h.body} placeholder="One or two sentences" maxLength={300} rows={2} onChange={(e) => set(`anatomy.hotspots.${i}.body`, e.target.value)} aria-label={`Point ${i + 1} text`} />
                </div>
                <button type="button" className="abtn abtn--ghost abtn--danger" onClick={() => { set('anatomy.hotspots', hotspots.filter((_, j) => j !== i)); setSelected(null); }}>
                  Remove
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
    </Card>
  );
}

function Photos({ draft, set, setStatus }) {
  const input = useRef(null);
  const [uploading, setUploading] = useState(0);
  const photos = draft.images;

  const upload = async (files) => {
    const list = [...files];
    setUploading(list.length);
    for (const file of list) {
      try {
        const { url } = await admin.upload(file);
        set('images', (imgs) => [...imgs, { url, title: '', body: '', kind: 'photo' }]);
      } catch (err) {
        setStatus({ state: 'error', msg: `${file.name}: ${err.error}` });
      }
      setUploading((n) => n - 1);
    }
    input.current.value = '';
  };

  const move = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= photos.length) return;
    const copy = [...photos];
    [copy[i], copy[j]] = [copy[j], copy[i]];
    set('images', copy);
  };

  const remove = (i) => {
    const gone = photos[i];
    set('images', photos.filter((_, j) => j !== i));
    if (draft.anatomy.image === gone.url) set('anatomy', { image: '', hotspots: [] });
    set('colors', (colors) => colors.map((c) => (c.image === gone.url ? { ...c, image: '' } : c)));
  };

  return (
    <Card
      title="Photos"
      intro="The first photo is the cover on the model picker and the big intro. Photos with a title also play in the walk-around. Mark battery and motor close-ups so they show in the powertrain section."
      aside={
        <>
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden onChange={(e) => e.target.files.length && upload(e.target.files)} />
          <button type="button" className="abtn abtn--gold" onClick={() => input.current.click()} disabled={uploading > 0}>
            {uploading ? `Uploading ${uploading}…` : 'Upload photos'}
          </button>
        </>
      }
    >
      {photos.length ? (
        <ul className="aphotos">
          {photos.map((p, i) => (
            <li key={`${p.url}-${i}`} className="aphoto">
              <div className="aphoto__img">
                <img src={assetUrl(p.url)} alt="" loading="lazy" />
                {i === 0 && <span className="aphoto__cover">Cover</span>}
                <div className="aphoto__tools">
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move earlier">←</button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === photos.length - 1} aria-label="Move later">→</button>
                  {i > 0 && <button type="button" onClick={() => set('images', [p, ...photos.filter((_, j) => j !== i)])}>Make cover</button>}
                </div>
              </div>
              <div className="aphoto__fields">
                <select value={p.kind} onChange={(e) => set(`images.${i}.kind`, e.target.value)} aria-label="Photo type">
                  {KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
                </select>
                <input value={p.title} placeholder="Title (optional)" maxLength={80} onChange={(e) => set(`images.${i}.title`, e.target.value)} aria-label="Title" />
                <textarea value={p.body} placeholder="Caption (optional)" maxLength={400} rows={2} onChange={(e) => set(`images.${i}.body`, e.target.value)} aria-label="Caption" />
                <button type="button" className="abtn abtn--ghost abtn--danger" onClick={() => remove(i)}>Remove photo</button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <button type="button" className="aphotos__empty" onClick={() => input.current.click()}>
          <BikeSilhouette label="" />
          <span>No photos yet. Upload JPG, PNG or WebP files up to 8 MB. Until then the site shows this line drawing.</span>
        </button>
      )}
    </Card>
  );
}

export default function Admin({ username, onLogout }) {
  const [bikes, setBikes] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [baseline, setBaseline] = useState('');
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ state: 'idle', msg: '' });
  const [slugTouched, setSlugTouched] = useState(false);
  const [view, setView] = useState(() => (window.location.hash === '#forms' ? 'forms' : 'models'));
  const [newForms, setNewForms] = useState(0);

  const showView = (v) => {
    setView(v);
    history.replaceState(null, '', v === 'forms' ? '#forms' : window.location.pathname);
    window.scrollTo(0, 0);
  };

  const loaded = useRef(false);
  const dirty = draft && JSON.stringify(draft) !== baseline;
  const isNew = selectedId === 'new';

  useEffect(() => {
    const load = () => {
      setLoadError('');
      admin
        .list()
        .then((list) => {
          loaded.current = true;
          setBikes(list);
          if (list[0]) open(list[0]);
        })
        .catch((e) => setLoadError(e.error));
    };
    load();
    // If the list failed because the session ended, fetch it again once the admin logs back in.
    const onLogin = () => !loaded.current && load();
    window.addEventListener('voltshark:admin-logged-in', onLogin);
    return () => window.removeEventListener('voltshark:admin-logged-in', onLogin);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const warn = (e) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function open(bike) {
    const d = bike ? toDraft(bike) : structuredClone(BLANK);
    setSelectedId(bike ? bike._id : 'new');
    setDraft(d);
    setBaseline(JSON.stringify(d));
    setErrors({});
    setStatus({ state: 'idle', msg: '' });
    setSlugTouched(!!bike);
  }

  const choose = (bike) => {
    if (dirty && !window.confirm('You have unsaved changes. Discard them?')) return;
    open(bike);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // `value` may be a function of the current value, for updates that race with typing (uploads).
  const set = (path, value) => {
    setDraft((d) => {
      const v = typeof value === 'function' ? value(getIn(d, path)) : value;
      let next = setIn(d, path, v);
      if (path === 'name' && !slugTouched) next = { ...next, slug: slugify(value) };
      return next;
    });
    if (errors[path]) setErrors((e) => ({ ...e, [path]: undefined }));
  };
  const bind = (path) => ({
    value: getIn(draft, path) ?? '',
    onChange: (e) => set(path, e.target.value),
    'aria-invalid': errors[path] ? 'true' : undefined,
  });

  function validate(d) {
    const e = {};
    if (!d.name.trim()) e.name = 'Enter the model name';
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(d.slug)) e.slug = 'Use lowercase letters, numbers and dashes';
    if (!(Number(d.topSpeed) > 0)) e.topSpeed = 'Enter a top speed';
    if (!(Number(d.mileage) > 0)) e.mileage = 'Enter the average per charge';
    if (!(Number(d.chargeTime) > 0)) e.chargeTime = 'Enter a charging time';
    const pct = Number(d.advanceBooking.percent || 0);
    if (!(pct >= 0 && pct <= 100)) e['advanceBooking.percent'] = 'Use 0 to 100';
    if (d.colors.some((c) => !c.name.trim())) e.colors = 'Every colour needs a name';
    if (d.anatomy.hotspots.some((h) => !h.title.trim())) e.anatomy = 'Every point on the bike needs a title';
    return e;
  }

  async function save() {
    const found = validate(draft);
    setErrors(found);
    if (Object.keys(found).length) {
      setStatus({ state: 'error', msg: 'Some fields need fixing.' });
      document.querySelector('[aria-invalid="true"], .afield__error')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setStatus({ state: 'saving', msg: '' });
    try {
      const body = fromDraft(draft);
      const savedBike = isNew ? await admin.create(body) : await admin.update(selectedId, body);
      setBikes((list) => {
        const rest = list.filter((b) => b._id !== savedBike._id);
        return [...rest, savedBike].sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
      });
      const d = toDraft(savedBike);
      setSelectedId(savedBike._id);
      setDraft(d);
      setBaseline(JSON.stringify(d));
      setSlugTouched(true);
      setStatus({ state: 'done', msg: `Saved ${savedBike.name}.` });
    } catch (err) {
      setErrors(err.fields ?? {});
      setStatus({ state: 'error', msg: err.error });
    }
  }

  async function remove() {
    if (!window.confirm(`Delete the ${draft.name || 'new'} model? This removes it from the site and can't be undone.`)) return;
    if (isNew) return open(bikes[0]);
    try {
      await admin.remove(selectedId);
      const rest = bikes.filter((b) => b._id !== selectedId);
      setBikes(rest);
      open(rest[0]);
      setStatus({ state: 'done', msg: 'Model deleted.' });
    } catch (err) {
      setStatus({ state: 'error', msg: err.error });
    }
  }

  const preview = useMemo(() => {
    if (!draft) return null;
    return { top: Number(draft.topSpeed) || 0, mileage: Number(draft.mileage) || 0, charge: Number(draft.chargeTime) || 0 };
  }, [draft]);

  const errorList = Object.entries(errors).filter(([, v]) => v);

  return (
    <div className="admin">
      <header className="admin__bar">
        <a href="/" className="admin__logo" aria-label="Back to the site"><Logo /></a>
        <span className="admin__tag">Admin</span>
        <nav className="admin__tabs" role="tablist" aria-label="Admin sections">
          <button type="button" role="tab" aria-selected={view === 'models'} onClick={() => showView('models')}>Models</button>
          <button type="button" role="tab" aria-selected={view === 'forms'} onClick={() => showView('forms')}>
            Forms
            {newForms > 0 && <span className="admin__count" aria-label={`${newForms} new`}>{newForms}</span>}
          </button>
        </nav>
        <a className="admin__site" href="/" target="_blank" rel="noreferrer">Open site ↗</a>
        <div className="admin__user">
          <span className="admin__who" title={`Logged in as ${username}`}>{username}</span>
          <button type="button" className="abtn abtn--ghost admin__logout" onClick={() => (!dirty || window.confirm('You have unsaved changes. Log out anyway?')) && onLogout()}>
            Log out
          </button>
        </div>
      </header>

      {loadError && (
        <div className="admin__load-error" role="alert">
          <p>{loadError}</p>
          <button className="abtn" onClick={() => window.location.reload()}>Try again</button>
        </div>
      )}

      <AdminForms active={view === 'forms'} onNewCount={setNewForms} />

      {bikes && (
        <div className="admin__layout" hidden={view !== 'models'}>
          <aside className="admin__side">
            <p className="admin__side-label">Models</p>
            <nav className="admin__models" aria-label="Models">
              {bikes.map((b) => (
                <button key={b._id} type="button" className={b._id === selectedId ? 'is-on' : ''} onClick={() => choose(b)}>
                  <span className="admin__thumb">{b.images[0] ? <img src={assetUrl(b.images[0].url)} alt="" /> : '⚡'}</span>
                  <span className="admin__model-name">
                    {b.name}
                    <small>{b.topSpeed} km/h · {formatPrice(b.price)}</small>
                  </span>
                </button>
              ))}
              {isNew && (
                <button type="button" className="is-on">
                  <span className="admin__thumb">+</span>
                  <span className="admin__model-name">{draft.name || 'New model'}<small>Not saved</small></span>
                </button>
              )}
            </nav>
            <button type="button" className="abtn abtn--ghost admin__add" onClick={() => choose(null)}>+ Add a model</button>
          </aside>

          {draft && (
            <main className="admin__main">
              <div className="admin__title">
                <h1>{draft.name || 'New model'}</h1>
                {!isNew && <a className="abtn abtn--ghost" href={bikePath(draft.slug)} target="_blank" rel="noreferrer">View on site ↗</a>}
              </div>

              <Card title="Model">
                <div className="agrid">
                  <Field label="Name" error={errors.name}>
                    <input {...bind('name')} placeholder="E-26" maxLength={40} />
                  </Field>
                  <Field label="Web address" hint={`voltshark…/bikes/${draft.slug || 'name'}`} error={errors.slug}>
                    <input {...bind('slug')} onChange={(e) => { setSlugTouched(true); set('slug', e.target.value.toLowerCase()); }} placeholder="e-26" maxLength={40} />
                  </Field>
                  <Field label="Tagline" hint="One line under the name in the intro" wide error={errors.tagline}>
                    <input {...bind('tagline')} maxLength={160} />
                  </Field>
                  <Field label="Description" hint="Shown beside the specs" wide error={errors.description}>
                    <textarea {...bind('description')} rows={4} maxLength={2000} />
                  </Field>
                </div>
              </Card>

              <Card
                title="Performance"
                intro="These drive the speedometer demo, the picker cards and the comparison."
                aside={
                  <div className="apreview" aria-label="Preview">
                    <MiniGauge value={preview.top} frac={preview.top / 120} unit="km/h" label="Top speed" decimals={decimalsOf(preview.top)} />
                    <MiniGauge value={preview.mileage} frac={preview.mileage / 200} unit="km" label="Average" decimals={decimalsOf(preview.mileage)} tone="strip" />
                    <MiniGauge value={preview.charge} frac={preview.charge / 10} unit="hours" label="Charge" decimals={decimalsOf(preview.charge)} tone="red" />
                  </div>
                }
              >
                <div className="agrid agrid--3">
                  <Field label="Top speed (km/h)" error={errors.topSpeed}>
                    <input {...bind('topSpeed')} type="number" inputMode="decimal" min="1" max="300" step="any" />
                  </Field>
                  <Field label="Average (km per charge)" error={errors.mileage}>
                    <input {...bind('mileage')} type="number" inputMode="decimal" min="1" max="1000" step="any" />
                  </Field>
                  <Field label="Charging time (hours)" hint={Number(draft.chargeTime) > 0 ? formatHours(Number(draft.chargeTime)) : 'Empty to full'} error={errors.chargeTime}>
                    <input {...bind('chargeTime')} type="number" inputMode="decimal" min="0.1" max="48" step="any" />
                  </Field>
                  <Field label="Battery" hint="For example 72V 30Ah or 1.5 kWh" error={errors.battery}>
                    <input {...bind('battery')} maxLength={60} placeholder="72V 30Ah" />
                  </Field>
                  <Field label="Motor" hint="Leave empty to hide" error={errors.motor}>
                    <input {...bind('motor')} maxLength={60} placeholder="1500 W BLDC hub motor" />
                  </Field>
                </div>
              </Card>

              <Card title="Price and availability" intro="All prices in Pakistani rupees. Leave a price at 0 to show “Price on request”.">
                <div className="agrid">
                  <Field label="Price (Rs)" hint={formatPrice(num(draft.price))} error={errors.price}>
                    <input {...bind('price')} type="number" inputMode="numeric" min="0" step="1" />
                  </Field>
                </div>

                <div className="astock">
                  <fieldset>
                    <legend>In stock</legend>
                    <Field label="Quantity" hint="0 shows “Sold out”" error={errors['inStock.qty']}>
                      <input {...bind('inStock.qty')} type="number" inputMode="numeric" min="0" step="1" />
                    </Field>
                    <Field label="Price (Rs)" hint={formatPrice(num(draft.inStock.price))} error={errors['inStock.price']}>
                      <input {...bind('inStock.price')} type="number" inputMode="numeric" min="0" step="1" />
                    </Field>
                  </fieldset>
                  <fieldset>
                    <legend>Under production</legend>
                    <Field label="Quantity" hint="0 hides this option" error={errors['production.qty']}>
                      <input {...bind('production.qty')} type="number" inputMode="numeric" min="0" step="1" />
                    </Field>
                    <Field label="Expected delivery date" error={errors['production.edd']}>
                      <input {...bind('production.edd')} type="date" />
                    </Field>
                    <Field label="Price (Rs)" hint={formatPrice(num(draft.production.price))} error={errors['production.price']}>
                      <input {...bind('production.price')} type="number" inputMode="numeric" min="0" step="1" />
                    </Field>
                  </fieldset>
                  <fieldset>
                    <legend>Advance booking</legend>
                    <Toggle label="Open for advance booking" checked={draft.advanceBooking.enabled} onChange={(v) => set('advanceBooking.enabled', v)} />
                    <Field label="Price (Rs)" hint={formatPrice(num(draft.advanceBooking.price))} error={errors['advanceBooking.price']}>
                      <input {...bind('advanceBooking.price')} type="number" inputMode="numeric" min="0" step="1" />
                    </Field>
                    <Field
                      label="Advance payment (%)"
                      hint={
                        Number(draft.advanceBooking.percent) > 0 && num(draft.advanceBooking.price || draft.price) > 0
                          ? `${formatPrice(Math.round((num(draft.advanceBooking.price || draft.price) * Number(draft.advanceBooking.percent)) / 100))} per bike`
                          : 'Share of the price paid up front'
                      }
                      error={errors['advanceBooking.percent']}
                    >
                      <input {...bind('advanceBooking.percent')} type="number" inputMode="decimal" min="0" max="100" step="any" />
                    </Field>
                    <Field label="Conditions" hint="For example when the rest is due" error={errors['advanceBooking.condition']}>
                      <textarea {...bind('advanceBooking.condition')} rows={3} maxLength={600} />
                    </Field>
                  </fieldset>
                </div>
              </Card>

              <Card
                title="Colours"
                intro="Shown as swatches on the model page and offered in the order form. Give a colour a stripe colour to show a split swatch, and a photo to switch the bike picture when someone taps it."
                aside={<button type="button" className="abtn abtn--ghost" onClick={() => set('colors', [...draft.colors, { name: '', hex: '#e2a93b', accent: '', image: '' }])}>+ Add colour</button>}
              >
                {errors.colors && <p className="afield__error">{errors.colors}</p>}
                {draft.colors.length ? (
                  <ul className="acolors">
                    {draft.colors.map((c, i) => (
                      <li key={i}>
                        <div className="acolors__pair">
                          <label className="acolors__swatch" style={{ '--c': c.hex, '--c2': c.accent || c.hex }} title="Main colour">
                            <input type="color" value={c.hex} onChange={(e) => set(`colors.${i}.hex`, e.target.value)} aria-label={`Colour ${i + 1}`} />
                          </label>
                          <label className={`acolors__accent${c.accent ? '' : ' is-empty'}`} style={{ '--c2': c.accent || '#000000' }} title="Stripe colour (optional)">
                            <input type="color" value={c.accent || '#d4a640'} onChange={(e) => set(`colors.${i}.accent`, e.target.value)} aria-label={`Colour ${i + 1} stripe colour`} />
                            {!c.accent && <span aria-hidden="true">+</span>}
                          </label>
                          {c.accent && (
                            <button type="button" className="acolors__clear" onClick={() => set(`colors.${i}.accent`, '')} aria-label={`Remove stripe colour from colour ${i + 1}`}>×</button>
                          )}
                        </div>
                        <input value={c.name} placeholder="Colour name" maxLength={40} onChange={(e) => set(`colors.${i}.name`, e.target.value)} aria-label={`Colour ${i + 1} name`} />
                        <select value={c.image || ''} onChange={(e) => set(`colors.${i}.image`, e.target.value)} aria-label={`Photo for colour ${i + 1}`}>
                          <option value="">No photo</option>
                          {draft.images.map((p, j) => (
                            <option key={`${p.url}-${j}`} value={p.url}>{p.title || `Photo ${j + 1}`} ({p.url.split('/').pop()})</option>
                          ))}
                        </select>
                        <button type="button" className="abtn abtn--ghost abtn--danger" onClick={() => set('colors', draft.colors.filter((_, j) => j !== i))}>Remove</button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="acard__empty">No colours yet. The site will say colours are to be announced.</p>
                )}
              </Card>

              <Photos draft={draft} set={set} setStatus={setStatus} />
              {errors.anatomy && <p className="afield__error">{errors.anatomy}</p>}
              <HotspotEditor draft={draft} set={set} />

              <div className="admin__danger">
                <button type="button" className="abtn abtn--ghost abtn--danger" onClick={remove}>Delete this model</button>
              </div>
            </main>
          )}
        </div>
      )}

      {draft && view === 'models' && (
        <div className={`admin__save${dirty ? ' is-dirty' : ''}${!dirty && status.state === 'idle' ? ' is-idle' : ''}`} role="region" aria-label="Save changes">
          <p className={`admin__status admin__status--${status.state}`} aria-live="polite">
            {status.state === 'saving' ? 'Saving…' : status.msg || (dirty ? 'Unsaved changes' : 'All changes saved')}
            {status.state === 'error' && errorList.length > 0 && <small>{errorList.map(([k, v]) => `${k}: ${v}`).join(' · ')}</small>}
          </p>
          <button type="button" className="abtn abtn--ghost" disabled={!dirty} onClick={() => open(isNew ? null : bikes.find((b) => b._id === selectedId))}>
            Discard
          </button>
          <button type="button" className="abtn abtn--gold" disabled={!dirty || status.state === 'saving'} onClick={save}>
            {isNew ? 'Create model' : 'Save changes'}
          </button>
        </div>
      )}
    </div>
  );
}
