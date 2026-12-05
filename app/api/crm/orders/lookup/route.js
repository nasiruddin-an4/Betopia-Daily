import { fetchEmployeeOrders, errorResponse } from '@/lib/server/crm';
import { getEmployee, AuthError, authErrorResponse } from '@/lib/server/msIdentity';

// POST /api/crm/orders/lookup — lists orders for the signed-in employee
export async function POST(request) {
  try {
    const employee = await getEmployee(request);
    const orders = await fetchEmployeeOrders(employee.email);
    return Response.json({ success: true, data: orders });
  } catch (err) {
    return err instanceof AuthError ? authErrorResponse(err) : errorResponse(err);
  }
}
