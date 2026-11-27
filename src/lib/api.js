// Backend address, e.g. https://voltshark-api.onrender.com (a trailing slash is tolerated).
const BASE = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '');
const TOKEN_KEY = 'voltshark-admin-token';

// The admin login token. Kept in localStorage so a refresh doesn't log the admin out; the server ends it after 12 hours.
export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}
export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage blocked: the login lasts until the tab closes */
  }
}

async function request(method, path, body) {
  let res;
  const isForm = body instanceof FormData;
  const isAdmin = path.startsWith('/api/admin');
  const headers = {};
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  if (isAdmin && getToken()) headers.Authorization = `Bearer ${getToken()}`;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw { error: 'Could not reach the server. Check your connection and try again.' };
  }
  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json().catch(() => ({})) : {};
  // A web page instead of JSON means the request never reached the API (usually VITE_API_URL is missing).
  if (res.ok && !isJson) {
    console.error(`Expected JSON from ${BASE || window.location.origin}${path}. Is VITE_API_URL set to the backend address?`);
    throw { error: 'Could not reach the server. Try again in a minute.' };
  }
  // A rejected login token anywhere in the admin: ask the admin to log in again.
  if (res.status === 401 && isAdmin && path !== '/api/admin/login') {
    setToken(null);
    window.dispatchEvent(new Event('voltshark:admin-logged-out'));
  }
  if (!res.ok) throw { status: res.status, error: data.error ?? 'Something went wrong. Try again.', fields: data.fields ?? {} };
  return data;
}

// Uploaded images live on the API server; prefix them when the client is hosted elsewhere.
export const assetUrl = (url) => (url?.startsWith('/uploads/') ? `${BASE}${url}` : url);

export const placeOrder = (order) => request('POST', '/api/orders', order);
export const getBikes = async () => {
  const bikes = await request('GET', '/api/bikes');
  if (!Array.isArray(bikes)) throw { error: 'Could not load the bikes. Try again in a minute.' };
  return bikes;
};

export const admin = {
  login: async (username, password) => {
    const res = await request('POST', '/api/admin/login', { username, password });
    setToken(res.token);
    return res;
  },
  me: () => request('GET', '/api/admin/me'),
  logout: async () => {
    try {
      await request('POST', '/api/admin/logout');
    } finally {
      setToken(null);
    }
  },
  list: () => request('GET', '/api/admin/bikes'),
  create: (bike) => request('POST', '/api/admin/bikes', bike),
  update: (id, bike) => request('PUT', `/api/admin/bikes/${id}`, bike),
  remove: (id) => request('DELETE', `/api/admin/bikes/${id}`),
  orders: () => request('GET', '/api/admin/orders'),
  setOrderStatus: (id, status) => request('PATCH', `/api/admin/orders/${id}`, { status }),
  removeOrder: (id) => request('DELETE', `/api/admin/orders/${id}`),
  upload: (file) => {
    const form = new FormData();
    form.append('image', file);
    return request('POST', '/api/admin/uploads', form);
  },
};
