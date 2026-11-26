import { useCallback, useEffect, useMemo, useState } from 'react';
import { admin } from '../lib/api.js';
import { formatPrice, OPTION_LABELS } from '../lib/bikes.js';
import './AdminForms.css';

export const STATUSES = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const orderRef = (o) => `#${o._id.slice(-6).toUpperCase()}`;

function timeAgo(date) {
  const s = Math.round((Date.now() - new Date(date)) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d} ${d === 1 ? 'day' : 'days'} ago`;
  return new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

const fullDate = (date) => new Date(date).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
// 03001234567 -> 923001234567 for WhatsApp links.
const whatsapp = (phone) => `https://wa.me/92${phone.slice(1)}`;

function exportCsv(orders) {
  const head = ['Ref', 'Date', 'Status', 'Name', 'Phone', 'Email', 'City', 'Address', 'Model', 'Option', 'Colour', 'Quantity', 'Unit price', 'Total', 'Advance %', 'Advance amount'];
  const rows = orders.map((o) => [
    orderRef(o),
    fullDate(o.createdAt),
    o.status,
    o.name,
    o.phone,
    o.email,
    o.city,
    o.address,
    o.model,
    OPTION_LABELS[o.option] ?? o.option,
    o.color,
    o.quantity,
    o.unitPrice,
    o.total,
    o.advancePercent,
    o.advanceAmount,
  ]);
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `voltshark-forms-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function OrderCard({ order, onStatus, onRemove }) {
  return (
    <article className={`aform aform--${order.status}`}>
      <header className="aform__head">
        <div className="aform__who">
          <h3>{order.name}</h3>
          <p>
            <span className="aform__ref">{orderRef(order)}</span>
            <time dateTime={order.createdAt} title={fullDate(order.createdAt)}>{timeAgo(order.createdAt)}</time>
          </p>
        </div>
        <label className={`aform__status aform__status--${order.status}`}>
          <span className="sr-only">Status</span>
          <select value={order.status} onChange={(e) => onStatus(order, e.target.value)}>
            {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </label>
      </header>

      <div className="aform__body">
        <dl className="aform__list">
          <div><dt>Phone</dt><dd><a href={`tel:${order.phone}`}>{order.phone}</a></dd></div>
          <div><dt>Email</dt><dd><a href={`mailto:${order.email}`}>{order.email}</a></dd></div>
          <div><dt>City</dt><dd>{order.city}</dd></div>
          {order.address && <div><dt>Address</dt><dd>{order.address}</dd></div>}
        </dl>
        <dl className="aform__list aform__list--order">
          <div><dt>Model</dt><dd><strong>{order.model}</strong></dd></div>
          <div><dt>Option</dt><dd>{OPTION_LABELS[order.option] ?? order.option}</dd></div>
          {order.color && <div><dt>Colour</dt><dd>{order.color}</dd></div>}
          <div><dt>Quantity</dt><dd>{order.quantity} × {formatPrice(order.unitPrice)}</dd></div>
          <div className="aform__total"><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div>
          {order.advanceAmount > 0 && <div><dt>Advance ({order.advancePercent}%)</dt><dd className="aform__advance">{formatPrice(order.advanceAmount)}</dd></div>}
        </dl>
      </div>

      <footer className="aform__foot">
        <a className="abtn abtn--ghost" href={`tel:${order.phone}`}>Call</a>
        <a className="abtn abtn--ghost" href={whatsapp(order.phone)} target="_blank" rel="noreferrer">WhatsApp</a>
        <a className="abtn abtn--ghost" href={`mailto:${order.email}?subject=${encodeURIComponent(`Your Voltshark ${order.model} request ${orderRef(order)}`)}`}>Email</a>
        <button type="button" className="abtn abtn--ghost abtn--danger aform__delete" onClick={() => onRemove(order)}>Delete</button>
      </footer>
    </article>
  );
}

export default function AdminForms({ active, onNewCount }) {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('all');
  const [model, setModel] = useState('all');
  const [query, setQuery] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    admin
      .orders()
      .then(setOrders)
      .catch((e) => setError(e.error))
      .finally(() => setLoading(false));
  }, []);

  // Load once for the tab badge, then refresh every time the tab is opened so new forms show up.
  useEffect(() => {
    load();
  }, [active, load]);

  useEffect(() => {
    window.addEventListener('voltshark:admin-logged-in', load);
    return () => window.removeEventListener('voltshark:admin-logged-in', load);
  }, [load]);

  useEffect(() => {
    if (orders) onNewCount?.(orders.filter((o) => o.status === 'new').length);
  }, [orders, onNewCount]);

  const models = useMemo(() => [...new Set((orders ?? []).map((o) => o.model))].sort(), [orders]);
  const counts = useMemo(() => {
    const c = { all: 0 };
    (orders ?? []).forEach((o) => {
      if (model !== 'all' && o.model !== model) return;
      c.all += 1;
      c[o.status] = (c[o.status] ?? 0) + 1;
    });
    return c;
  }, [orders, model]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (orders ?? []).filter(
      (o) =>
        (status === 'all' || o.status === status) &&
        (model === 'all' || o.model === model) &&
        (!q || [o.name, o.phone, o.email, o.city, o.address, orderRef(o)].some((v) => v?.toLowerCase().includes(q)))
    );
  }, [orders, status, model, query]);

  const changeStatus = async (order, next) => {
    const prev = order.status;
    setOrders((list) => list.map((o) => (o._id === order._id ? { ...o, status: next } : o)));
    try {
      await admin.setOrderStatus(order._id, next);
    } catch (e) {
      setOrders((list) => list.map((o) => (o._id === order._id ? { ...o, status: prev } : o)));
      setError(e.error);
    }
  };

  const remove = async (order) => {
    if (!window.confirm(`Delete the form from ${order.name} (${orderRef(order)})? This can't be undone.`)) return;
    try {
      await admin.removeOrder(order._id);
      setOrders((list) => list.filter((o) => o._id !== order._id));
    } catch (e) {
      setError(e.error);
    }
  };

  return (
    <section className="aforms" hidden={!active} aria-labelledby="forms-title">
      <div className="aforms__top">
        <div>
          <h1 id="forms-title">Forms</h1>
          <p>Every order request sent from the site, newest first.</p>
        </div>
        <div className="aforms__actions">
          <button type="button" className="abtn abtn--ghost" onClick={load} disabled={loading}>{loading ? 'Refreshing…' : 'Refresh'}</button>
          <button type="button" className="abtn abtn--gold" onClick={() => exportCsv(shown)} disabled={!shown.length}>Download CSV</button>
        </div>
      </div>

      <div className="aforms__filters">
        <div className="aforms__chips" role="tablist" aria-label="Filter by status">
          {[{ value: 'all', label: 'All' }, ...STATUSES].map((s) => (
            <button
              key={s.value}
              type="button"
              role="tab"
              aria-selected={status === s.value}
              className={`aforms__chip aforms__chip--${s.value}${status === s.value ? ' is-on' : ''}`}
              onClick={() => setStatus(s.value)}
            >
              {s.label}
              <span>{counts[s.value] ?? 0}</span>
            </button>
          ))}
        </div>
        <div className="aforms__search">
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, phone, email, city or ref" aria-label="Search forms" />
          <select value={model} onChange={(e) => setModel(e.target.value)} aria-label="Filter by model">
            <option value="all">All models</option>
            {models.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
      </div>

      {error && <p className="aforms__error" role="alert">{error}</p>}

      {orders === null ? (
        !error && <p className="aforms__empty">Loading forms…</p>
      ) : shown.length ? (
        <div className="aforms__list">
          {shown.map((o) => <OrderCard key={o._id} order={o} onStatus={changeStatus} onRemove={remove} />)}
        </div>
      ) : (
        <p className="aforms__empty">{orders.length ? 'No forms match these filters.' : 'No forms yet. Orders sent from the site will appear here.'}</p>
      )}
    </section>
  );
}
