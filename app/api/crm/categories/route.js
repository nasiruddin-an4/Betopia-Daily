import { crm, fetchAllCrmProducts, isProductInStock, mapCategory, errorResponse } from '@/lib/server/crm';
import { getEmployee, AuthError, authErrorResponse } from '@/lib/server/msIdentity';

// Count only in-stock products per category so categories with zero available items stay hidden
const TTL_MS = 60 * 1000;
let cached = null;

async function loadCategories() {
  const { data = [] } = await crm('/categories');
  const counts = await Promise.all(
    data.map((c) =>
      fetchAllCrmProducts({ category: c.slug })
        .then((items) => items.filter(isProductInStock).length)
        .catch(() => null)
    )
  );
  return data.map((c, i) => mapCategory(c, counts[i]));
}

// GET /api/crm/categories
export async function GET(request) {
  try {
    await getEmployee(request);
    if (!cached || cached.expires < Date.now()) {
      cached = { data: await loadCategories(), expires: Date.now() + TTL_MS };
    }
    return Response.json({ success: true, data: cached.data });
  } catch (err) {
    return err instanceof AuthError ? authErrorResponse(err) : errorResponse(err);
  }
}
