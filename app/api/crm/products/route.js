import { crm, mapProduct, errorResponse } from '@/lib/server/crm';
import { getEmployee, AuthError, authErrorResponse } from '@/lib/server/msIdentity';

// Storefront sort names -> CRM sort names
const SORTS = {
  price_low: 'price_asc',
  price_high: 'price_desc',
  newest: 'newest',
  name: 'name_asc',
};

// GET /api/crm/products?search=&category=&page=1&page_size=20&sort=price_low&all=true
export async function GET(request) {
  try {
    await getEmployee(request);
    const sp = new URL(request.url).searchParams;
    const fetchAll = sp.get('all') === 'true' || sp.get('all') === '1';
    const page = Math.max(1, parseInt(sp.get('page')) || 1);
    const perPage = fetchAll ? 100 : Math.min(100, Math.max(1, parseInt(sp.get('page_size')) || 24));

    const buildQuery = (pageNum) => {
      const qs = new URLSearchParams({ page: String(pageNum), per_page: String(perPage) });
      const search = (sp.get('search') || '').trim();
      const category = (sp.get('category') || '').trim();
      const sort = SORTS[sp.get('sort')];
      if (search) qs.set('q', search); // the CRM's search parameter is `q`
      if (category) qs.set('category', category);
      if (sort) qs.set('sort', sort);
      return qs;
    };

    const firstRes = await crm(`/products?${buildQuery(fetchAll ? 1 : page)}`);
    let rawItems = firstRes.data || [];
    const total = firstRes.pagination?.total ?? rawItems.length;

    if (fetchAll && total > perPage) {
      const totalPages = Math.ceil(total / perPage);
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

    return Response.json({
      success: true,
      data: rawItems.map(mapProduct),
      meta: {
        count: total,
        page: fetchAll ? 1 : firstRes.pagination?.page ?? page,
        page_size: fetchAll ? rawItems.length : firstRes.pagination?.per_page ?? perPage,
      },
    });
  } catch (err) {
    return err instanceof AuthError ? authErrorResponse(err) : errorResponse(err);
  }
}
