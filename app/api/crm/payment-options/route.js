import { crm, mapLoanLimit, errorResponse } from '@/lib/server/crm';
import { getEmployee, AuthError, authErrorResponse } from '@/lib/server/msIdentity';
import { PAYMENT_LABELS, isSalaryAdvanceOpen } from '@/lib/order-fulfillment';

// GET /api/crm/payment-options — payment methods the store takes, plus the signed-in
// employee's salary loan limit. The limit is derived from salary, so it is only ever
// looked up for the SSO-verified email and never cached.
export async function GET(request) {
  try {
    const employee = await getEmployee(request);
    const store = await crm('/store');
    let methods = (store.data?.payment_methods || []).filter((m) =>
      Object.hasOwn(PAYMENT_LABELS, m) && (m !== 'loan' || isSalaryAdvanceOpen()));
    let loan = null;
    let loanMessage = null;
    let loanRetryable = false;

    if (methods.includes('loan')) {
      try {
        const res = await crm(`/employees/loan-limit?email=${encodeURIComponent(employee.email)}`);
        loan = mapLoanLimit(res.data);
      } catch (err) {
        if (err.code === 'loan_unavailable') {
          methods = methods.filter((m) => m !== 'loan');
        } else if (err.code === 'employee_not_found') {
          loanMessage = err.message;
        } else {
          console.error('[crm] loan-limit', err.message);
        }
      }
      // Cash checkout must keep working when only the limit lookup fails
      if (methods.includes('loan') && !loan && !loanMessage) {
        loanMessage = 'Your salary advance limit could not be checked.';
        loanRetryable = true;
      }
    }

    return Response.json(
      { success: true, data: { methods, loan, loan_message: loanMessage, loan_retryable: loanRetryable } },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (err) {
    return err instanceof AuthError ? authErrorResponse(err) : errorResponse(err);
  }
}
