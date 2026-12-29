import { randomUUID } from 'node:crypto';
import { crm, mapOrder, fetchEmployeeOrders, resolveLines, errorResponse, CrmError } from '@/lib/server/crm';
import { getEmployee, AuthError, authErrorResponse } from '@/lib/server/msIdentity';
import { PICKUP_METHOD, PAYMENT_LABELS, LOAN_PAYMENT_LABEL, isSalaryAdvanceOpen } from '@/lib/order-fulfillment';

const IDEMPOTENCY_RE = /^[A-Za-z0-9_-]{8,128}$/;

// GET /api/crm/orders — returns all orders placed by the signed-in employee
export async function GET(request) {
  try {
    const employee = await getEmployee(request);
    const orders = await fetchEmployeeOrders(employee.email);
    return Response.json({ success: true, data: orders });
  } catch (err) {
    return err instanceof AuthError ? authErrorResponse(err) : errorResponse(err);
  }
}

// POST /api/crm/orders  { lines: [{ slug, variant_id?, quantity }], phone, payment_method?, idempotency_key }
// Places a pickup order under the SSO-verified employee, paid in cash at collection
// ('cash', the default) or deducted from their salary ('loan'). The CRM enforces the loan limit.
// The CRM holds the quantity immediately; its team confirms and processes the order.
export async function POST(request) {
  try {
    const employee = await getEmployee(request);
    const body = await request.json().catch(() => ({}));

    const phone = String(body.phone || employee.phone || '').trim().slice(0, 40);
    if (!phone) throw new CrmError('Please add your phone number before placing an order.', 400, 'phone_required');

    const paymentMethod = body.payment_method ?? 'cash';
    if (typeof paymentMethod !== 'string' || !Object.hasOwn(PAYMENT_LABELS, paymentMethod)) {
      throw new CrmError('Please choose a valid payment method.', 400, 'payment_method_unavailable');
    }

    if (paymentMethod === 'loan' && !isSalaryAdvanceOpen()) {
      throw new CrmError(`${LOAN_PAYMENT_LABEL} has ended. Please pay for this order in cash.`, 400, 'advance_closed');
    }

    const lines = await resolveLines(body.lines);
    const idempotencyKey = IDEMPOTENCY_RE.test(body.idempotency_key || '') ? body.idempotency_key : `bd-${randomUUID()}`;

    const res = await crm('/orders', {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: {
        employee: {
          email: employee.email,
          ...(employee.name ? { name: employee.name } : {}),
          phone,
        },
        lines,
        phone,
        payment_method: paymentMethod,
      },
    });

    // The phone is needed later to look the order up again
    const order = mapOrder(res.data);
    return Response.json({
      success: true,
      data: {
        ...order,
        shipping_method: order.shipping_method || PICKUP_METHOD,
        lookup_phone: phone,
      },
    }, { status: 201 });
  } catch (err) {
    return err instanceof AuthError ? authErrorResponse(err) : errorResponse(err);
  }
}
