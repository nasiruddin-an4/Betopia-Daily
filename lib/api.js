// Storefront data client. Everything goes through this app's own /api/crm routes,
// which talk to the CRM on the server (see lib/server/crm.js).
import { getAccessToken } from './msal';
import { useUserStore } from '../store/useUserStore';

async function resolveAuthToken() {
  const fresh = await getAccessToken();
  if (fresh) {
    if (useUserStore.getState().msalToken !== fresh) {
      useUserStore.setState({ msalToken: fresh });
    }
    return fresh;
  }
  return useUserStore.getState().msalToken;
}

// A stalled read must end in an error the page can offer to retry, not an endless spinner.
// Orders are never cut off: the CRM may still be creating one.
const READ_TIMEOUT_MS = 25 * 1000;

async function fetchAPI(endpoint, options = {}) {
  try {
    const headers = new Headers(options.headers || {});
    if (!headers.has('Authorization')) {
      const token = await resolveAuthToken();
      if (token) headers.set('Authorization', `Bearer ${token}`);
    }

    const isRead = !options.method || options.method === 'GET';
    const res = await fetch(`/api/crm/${endpoint}`, {
      ...options,
      headers,
      ...(isRead ? { signal: AbortSignal.timeout(READ_TIMEOUT_MS) } : {}),
    });
    const data = await res.json().catch(() => ({}));

    if (res.status === 401 || res.status === 403) {
      const store = useUserStore.getState();
      if (store.isAuthenticated) {
        store.logout(data?.message || 'Your session has expired. Please sign in again.');
      }
      return { success: false, message: data?.message || 'Unauthorized', data: null };
    }

    if (!res.ok && data.success === undefined) {
      return { success: false, message: `HTTP error ${res.status}`, data: null };
    }
    return data;
  } catch (error) {
    console.error(`API Error on ${endpoint}:`, error);
    return { success: false, message: 'Network error', data: null };
  }
}

function withQuery(endpoint, params = {}) {
  const searchParams = new URLSearchParams();
  Object.keys(params).forEach(key => {
    if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
      searchParams.append(key, params[key]);
    }
  });
  const qs = searchParams.toString();
  return `${endpoint}${qs ? `?${qs}` : ''}`;
}

const authed = (token, body) => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  body: JSON.stringify(body),
});

export const api = {
  getCategories: () => fetchAPI('categories'),
  // params: search, category (slug), page, page_size, sort (price_low | price_high | newest | name)
  getProducts: (params = {}) => fetchAPI(withQuery('products', params)),
  getProduct: (slug) => fetchAPI(`products/${encodeURIComponent(slug)}`),

  // payload: { lines: [{ slug, variant_id, quantity }], phone }
  validateCart: (token, payload) => fetchAPI('cart/validate', authed(token, payload)),
  // payment methods the store takes, and the signed-in employee's salary loan limit
  getPaymentOptions: () => fetchAPI('payment-options'),
  // payload: { lines, phone, payment_method: 'cash' | 'loan', idempotency_key }
  createOrder: (token, payload) => fetchAPI('orders', authed(token, payload)),
  // orders for the signed-in employee
  getOrders: () => fetchAPI('orders'),
  // legacy alias
  lookupOrders: (token, refs) => fetchAPI('orders/lookup', authed(token, { orders: refs })),
};
