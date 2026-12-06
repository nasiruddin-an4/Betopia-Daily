import { fetchAllCrmProducts, isProductInStock, mapProduct, errorResponse } from '@/lib/server/crm';
import { getEmployee, AuthError, authErrorResponse } from '@/lib/server/msIdentity';

// Storefront sort names -> CRM sort names
const SORTS = {
  price_low: 'price_asc',
  price_high: 'price_desc',
  newest: 'newest',
  name: 'name_asc',
};

// Brief in-memory cache so infinite scroll & search stay fast while hiding out-of-stock items accurately
const TTL_MS = 15 * 1000;
const queryCache = new Map(); // cacheKey -> { items, expires }

async function getInStockProducts({ q, category, sort }) {
  const key = JSON.stringify({ q, category, sort });
  const hit = queryCache.get(key);
  if (hit && hit.expires > Date.now()) return hit.items;

  const rawItems = await fetchAllCrmProducts({ q, category, sort });
  const inStockItems = rawItems.filter(isProductInStock).map(mapProduct);
  queryCache.set(key, { items: inStockItems, expires: Date.now() + TTL_MS });
  if (queryCache.size > 100) queryCache.delete(queryCache.keys().next().value);
  return inStockItems;
}

// GET /api/crm/products?search=&category=&page=1&page_size=20&sort=price_low&all=true
export async function GET(request) {
  try {
    await getEmployee(request);
    const sp = new URL(request.url).searchParams;
    const fetchAll = sp.get('all') === 'true' || sp.get('all') === '1';
    const page = Math.max(1, parseInt(sp.get('page')) || 1);
    const perPage = Math.min(100, Math.max(1, parseInt(sp.get('page_size')) || 24));

    const q = (sp.get('search') || '').trim();
    const category = (sp.get('category') || '').trim();
    const sort = SORTS[sp.get('sort')] || '';

    const inStockItems = await getInStockProducts({ q, category, sort });
    const total = inStockItems.length;
    const data = fetchAll
      ? inStockItems
      : inStockItems.slice((page - 1) * perPage, page * perPage);

    return Response.json({
      success: true,
      data,
      meta: {
        count: total,
        page: fetchAll ? 1 : page,
        page_size: fetchAll ? data.length : perPage,
      },
    });
  } catch (err) {
    return err instanceof AuthError ? authErrorResponse(err) : errorResponse(err);
  }
}
