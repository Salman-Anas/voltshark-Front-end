const BASE = import.meta.env.VITE_API_URL ?? '';

async function request(method, path, body) {
  let res;
  const isForm = body instanceof FormData;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw { error: 'Could not reach the server. Check your connection and try again.' };
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw { error: data.error ?? 'Something went wrong. Try again.', fields: data.fields ?? {} };
  return data;
}

// Uploaded images live on the API server; prefix them when the client is hosted elsewhere.
export const assetUrl = (url) => (url?.startsWith('/uploads/') ? `${BASE}${url}` : url);

export const placeOrder = (order) => request('POST', '/api/orders', order);
export const getBikes = () => request('GET', '/api/bikes');

export const admin = {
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
