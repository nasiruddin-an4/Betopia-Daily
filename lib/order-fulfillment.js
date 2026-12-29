export const PICKUP_METHOD = 'Pickup from point';
export const PICKUP_PAYMENT_LABEL = 'Cash at Pickup';
export const LOAN_PAYMENT_LABEL = 'Salary Advance';

// The ERP calls this method 'loan'; employees only ever see "Salary Advance".
// Payment methods this storefront can check out with, keyed by the ERP's payment_method code
export const PAYMENT_LABELS = {
  cash: PICKUP_PAYMENT_LABEL,
  loan: LOAN_PAYMENT_LABEL,
};

// Salary Advance is offered through 31 December 2026, 11:59 PM Bangladesh time, and is
// deducted from the December salary. Update both values together to offer it again.
export const SALARY_ADVANCE = {
  deductMonth: 'December',
  closesAt: '2027-01-01T00:00:00+06:00',
};

export const isSalaryAdvanceOpen = () => Date.now() < Date.parse(SALARY_ADVANCE.closesAt);
