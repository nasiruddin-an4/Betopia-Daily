import { crm, mapProduct, errorResponse } from '@/lib/server/crm';
import { getEmployee, AuthError, authErrorResponse } from '@/lib/server/msIdentity';

// GET /api/crm/products/:slug  (includes variants and live stock)
export async function GET(request, { params }) {
  try {
    await getEmployee(request);
    const { id } = await params;
    const res = await crm(`/products/${encodeURIComponent(id)}`);
    return Response.json({ success: true, data: mapProduct(res.data) });
  } catch (err) {
    return err instanceof AuthError ? authErrorResponse(err) : errorResponse(err);
  }
}
