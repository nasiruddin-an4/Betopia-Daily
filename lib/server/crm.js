// Server-side client for the Betopia ERP e-commerce API (Odoo, /api/ecom/v1).
// Only import this from route handlers in app/api — the store key must never reach the browser.
//
// Env:
//   CRM_API_URL  e.g. https://erp.betopiagroup.com/api/ecom/v1
//   CRM_API_KEY  store key, sent as X-Store-Key

import { PICKUP_METHOD, PAYMENT_LABELS } from '@/lib/order-fulfillment';

const API_URL = (process.env.CRM_API_URL || '').replace(/\/+$/, '');
const API_KEY = process.env.CRM_API_KEY;

export class CrmError extends Error {
  constructor(message, status = 502, code = 'crm_error', details = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/**
 * Calls the CRM API. Returns the parsed JSON body; throws CrmError on non-2xx
 * with the CRM's own error message (e.g. out_of_stock).
 */
export async function crm(path, { method = 'GET', body, headers = {}, raw = false } = {}) {
  if (!API_URL || !API_KEY) throw new CrmError('CRM is not configured. Set CRM_API_URL and CRM_API_KEY.', 500, 'not_configured');

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      'X-Store-Key': API_KEY,
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    // Only for JSON reads: orders must not be cut off, and images stream at the browser's pace
    ...(method === 'GET' && !raw ? { signal: AbortSignal.timeout(15 * 1000) } : {}),
  });

  if (raw) {
    if (!res.ok) throw new CrmError(`CRM HTTP ${res.status}`, res.status === 404 ? 404 : 502);
    return res;
  }

  const text = await res.text();
  let json = {};
  try { json = text ? JSON.parse(text) : {}; } catch { /* HTML error page */ }

  if (!res.ok) {
    const err = json.error || {};
    // Pass client-side problems (stock, validation, not found) through; hide server faults
    const status = res.status >= 500 ? 502 : res.status;
    throw new CrmError(err.message || `CRM HTTP ${res.status}`, status, err.code || 'crm_error', err.details || null);
  }
  return json;
}

// ---------- Mapping CRM records to the shape the storefront uses ----------

const LOW_STOCK_THRESHOLD = 5;
const IMAGE_PREFIX = '/api/ecom/v1/images/';

/** CRM image paths need the store key, so they are served through /api/crm/images/... */
export function proxiedImage(url) {
  if (!url || typeof url !== 'string') return null;
  const i = url.indexOf(IMAGE_PREFIX);
  return i === -1 ? null : `/api/crm/images/${url.slice(i + IMAGE_PREFIX.length)}`;
}

// available_quantity is null when the CRM doesn't track stock for the product
const knownQty = (v) => (v?.available_quantity == null ? null : Number.isFinite(Number(v.available_quantity)) ? Number(v.available_quantity) : null);

function isVariantInStock(v) {
  if (!v) return true;
  if (v.in_stock === false || v.can_fulfill === false) return false;
  const qty = knownQty(v);
  return qty === null || qty > 0;
}

export function isProductInStock(p) {
  if (!p) return false;
  if (p.in_stock === false || p.can_fulfill === false) return false;
  const qty = knownQty(p);
  if (qty !== null && qty <= 0) return false;
  const variants = Array.isArray(p.variants) ? p.variants : null;
  if (variants && variants.length > 0) {
    return variants.some(isVariantInStock);
  }
  return true;
}

function stockStatus(source) {
  if (!source) return 'In stock';
  if (!isVariantInStock(source)) return 'Out of stock';
  const qty = knownQty(source);
  return qty !== null && qty <= LOW_STOCK_THRESHOLD ? 'Limited' : 'In stock';
}

export async function fetchAllCrmProducts(params = {}) {
  const buildQuery = (pageNum) => {
    const qs = new URLSearchParams({ page: String(pageNum), per_page: '100' });
    if (params.q) qs.set('q', params.q);
    if (params.category) qs.set('category', params.category);
    if (params.sort) qs.set('sort', params.sort);
    return qs;
  };

  const firstRes = await crm(`/products?${buildQuery(1)}`);
  const rawItems = [...(firstRes.data || [])];
  const total = firstRes.pagination?.total ?? rawItems.length;

  if (total > 100) {
    const totalPages = Math.ceil(total / 100);
    const rest = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) => crm(`/products?${buildQuery(i + 2)}`))
    );
    const seen = new Set(rawItems.map((p) => p.id));
    for (const res of rest) {
      for (const p of res.data || []) {
        if (!seen.has(p.id)) {
          seen.add(p.id);
          rawItems.push(p);
        }
      }
    }
  }

  return rawItems;
}

export function mapProduct(p) {
  const price = Number(p.price) || 0;
  const compareAt = Number(p.compare_at_price) || 0;
  const onSale = compareAt > price;
  const variants = Array.isArray(p.variants) ? p.variants : null;
  const variant = variants?.find(isVariantInStock) || variants?.[0] || null;
  const stockSource = variant || p;
  const image = proxiedImage(p.image_url);
  const gallery = (Array.isArray(p.gallery) ? p.gallery : [])
    .map((g) => proxiedImage(typeof g === 'string' ? g : g?.image_url))
    .filter(Boolean);
  const images = [image, ...gallery].filter(Boolean).map((src, i) => ({ id: i + 1, image: src }));

  return {
    id: String(p.id),
    slug: p.slug,
    name: p.name,
    // Storefront convention: `price` is the regular price, `discounted_price` the sale price
    price: onSale ? compareAt : price,
    discounted_price: onSale ? price : null,
    discount_amount: onSale ? Math.round((compareAt - price) * 100) / 100 : 0,
    currency: p.currency || 'BDT',
    unit: '',
    short_description: p.short_description || '',
    description: p.description_html || p.short_description || '',
    first_image: image,
    images,
    // Detail endpoint carries variant_id & sku; list & detail both carry stock info
    variant_id: variant?.variant_id ?? null,
    sku: variant?.sku ?? null,
    stock_qty: knownQty(stockSource),
    stock_status: stockStatus(stockSource),
    pickup_point: p.pickup_point || null,
    category: null,
    tags: [],
  };
}

export function mapCategory(c, productCount = null) {
  return {
    id: c.slug,
    slug: c.slug,
    name: c.name,
    description: c.description || '',
    icon: proxiedImage(c.image_url),
    parent_slug: c.parent_slug || null,
    product_count: productCount,
  };
}

const STATUS_LABEL = {
  new: 'Pending',
  confirmed: 'Confirmed',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  done: 'Delivered',
  cancelled: 'Cancelled',
  canceled: 'Cancelled',
};

const titleCase = (s) => String(s || '').replace(/_/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());

export function mapOrder(o) {
  const lines = (Array.isArray(o.lines) ? o.lines : []).map((line) => ({
    name: line.name || '',
    variant_id: line.variant_id,
    quantity: Number(line.quantity) || 0,
    unit_price: Number(line.unit_price) || 0,
    subtotal: Number(line.subtotal) || 0,
    pickup_point: line.pickup_point || null,
  }));

  return {
    order_id: o.reference,
    order_number: o.number,
    reference: o.reference,
    status: STATUS_LABEL[o.status] || titleCase(o.status),
    erp_status: o.status,
    phone: o.phone || null,
    payment_state: o.payment_state,
    payment_method: PAYMENT_LABELS[o.payment_method] || titleCase(o.payment_method),
    payment_code: o.payment_method || null,
    delivery_address: o.delivery_address || o.address || null,
    shipping_method: o.shipping_method || PICKUP_METHOD,
    product_summary: o.product_summary || '',
    total_quantity: Number(o.total_quantity) || 0,
    pickup_points: Array.isArray(o.pickup_points) ? o.pickup_points : [],
    confirm_window_hours: o.confirm_window_hours ?? null,
    confirm_by: o.confirm_by || null,
    confirm_seconds_left: o.confirm_seconds_left ?? null,
    cancel_reason: o.cancel_reason || null,
    created_at: o.placed_at,
    currency: o.currency,
    subtotal: Number(o.subtotal) || 0,
    tax: Number(o.tax) || 0,
    total_amount: Number(o.total) || 0,
    lines,
    items: lines.map((line) => ({
      variant_id: line.variant_id,
      // CRM prefixes names with "[SKU] "
      product_name: String(line.name).replace(/^\[[^\]]*\]\s*/, ''),
      product_image: line.variant_id ? `/api/crm/images/variant/${line.variant_id}` : null,
      quantity: line.quantity,
      price: line.unit_price,
      subtotal: line.subtotal,
      pickup_point: line.pickup_point,
    })),
  };
}

/** Salary loan limit, from GET /employees/loan-limit or a loan_limit error's details */
export function mapLoanLimit(d) {
  if (d?.available == null || !Number.isFinite(Number(d.available))) return null;
  return {
    limit: Number(d.limit) || 0,
    used: Number(d.used) || 0,
    available: Number(d.available),
  };
}

export async function fetchEmployeeOrders(email) {
  const encodedEmail = encodeURIComponent(email);
  const res = await crm(`/orders?email=${encodedEmail}&per_page=50`);
  const list = Array.isArray(res.data) ? res.data : [];

  const detailed = await Promise.all(
    list.map((o) =>
      crm(`/orders/${encodeURIComponent(o.reference)}?email=${encodedEmail}`)
        .then((d) => mapOrder(d.data || o))
        .catch(() => mapOrder(o))
    )
  );

  return detailed.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
}

/**
 * Cart lines from the browser carry the product slug (and variant_id when known).
 * Resolves each to a CRM variant_id; throws a 409 if a product can no longer be sold.
 */
export async function resolveLines(rawLines) {
  const lines = (Array.isArray(rawLines) ? rawLines : [])
    .map((l) => ({
      slug: typeof l.slug === 'string' ? l.slug : null,
      variantId: parseInt(l.variant_id) || null,
      quantity: Math.floor(Number(l.quantity)),
    }))
    .filter((l) => (l.slug || l.variantId) && l.quantity > 0 && l.quantity <= 999);

  if (!lines.length) throw new CrmError('Your cart is empty.', 400, 'empty_cart');

  const unknown = [...new Set(lines.filter((l) => !l.variantId).map((l) => l.slug))];
  const variantBySlug = new Map();
  await Promise.all(unknown.map(async (slug) => {
    try {
      const { data } = await crm(`/products/${encodeURIComponent(slug)}`);
      const v = data?.variants?.find((x) => x.can_fulfill !== false) || data?.variants?.[0];
      if (v) variantBySlug.set(slug, v.variant_id);
    } catch (err) {
      if (err.status !== 404) throw err;
    }
  }));

  const missing = lines.filter((l) => !l.variantId && !variantBySlug.has(l.slug));
  if (missing.length) {
    throw new CrmError('Some products in your cart are no longer available. Please remove them and try again.', 409, 'unavailable');
  }

  // Merge duplicate variants
  const merged = new Map();
  for (const l of lines) {
    const id = l.variantId || variantBySlug.get(l.slug);
    merged.set(id, (merged.get(id) || 0) + l.quantity);
  }
  return [...merged].map(([variant_id, quantity]) => ({ variant_id, quantity }));
}

export function errorResponse(err) {
  const known = err instanceof CrmError;
  if (!known || err.status >= 500) console.error('[crm]', err.message);
  return Response.json(
    {
      success: false,
      code: known ? err.code : 'server_error',
      message: known ? err.message : 'Server error',
      data: null,
      ...(known && err.code === 'loan_limit' ? { loan: mapLoanLimit(err.details) } : {}),
    },
    { status: known ? err.status : 500 }
  );
}
