export const PICKUP_METHOD = 'Pickup from point';
export const PICKUP_PAYMENT_LABEL = 'Cash at Pickup';
export const LOAN_PAYMENT_LABEL = 'Salary Advance';

// The ERP calls this method 'loan'; employees only ever see "Salary Advance".
// Payment methods this storefront can check out with, keyed by the ERP's payment_method code
export const PAYMENT_LABELS = {
  cash: PICKUP_PAYMENT_LABEL,
  loan: LOAN_PAYMENT_LABEL,
};

/** "2027-01-01" -> "January 2027"; null when the ERP sent no usable month */
export function formatDeductMonth(value) {
  const date = new Date(`${String(value || '').slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}
