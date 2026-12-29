'use client';

import { useSyncExternalStore } from 'react';
import { SALARY_ADVANCE, isSalaryAdvanceOpen } from './order-fulfillment';

const MAX_TIMEOUT = 2 ** 31 - 1;

// Re-renders at the closing time, so a page left open drops the option by itself
function subscribe(onChange) {
  let timer;
  const schedule = () => {
    const wait = Date.parse(SALARY_ADVANCE.closesAt) - Date.now();
    if (wait <= 0) return onChange();
    timer = setTimeout(schedule, Math.min(wait, MAX_TIMEOUT));
  };
  schedule();
  return () => clearTimeout(timer);
}

/** True while employees may pay by Salary Advance */
export function useSalaryAdvanceOpen() {
  return useSyncExternalStore(subscribe, isSalaryAdvanceOpen, () => false);
}
