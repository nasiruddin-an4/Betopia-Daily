'use client';

import { useEffect, useState } from 'react';
import { Phone } from 'lucide-react';

const SHOP_CONTACTS = [
  { name: 'Rayhan Hossain Badhon', phone: '01332840848', branch: 'Ambon Complex' },
  { name: 'Noor', phone: '01335241639', branch: 'Ambon Complex' },
  { name: 'Hafijur Rahman Tonmay', phone: '01332840949', branch: 'Joypurhat Tower' },
  { name: 'Mahabub Morshed', phone: '01332840846', branch: 'SMT-Police Park' },
  { name: 'Imran', phone: '01332840729', branch: 'Warehouse' },
  { name: 'D.M. Ajmain Shahriar', phone: '01332840948', branch: 'Aqua Tower' },
  { name: 'Riyad Hossain', phone: '01402684847', branch: 'Daisy Garden' },
  { name: 'Mahmudul Hasan', phone: '01623838345', branch: 'Medona Tower' },
];

export default function OrderConfirmation({ order }) {
  const [secondsLeft, setSecondsLeft] = useState(null);
  const confirmBy = order?.confirm_by;
  const serverSecondsLeft = order?.confirm_seconds_left;

  useEffect(() => {
    const deadline = Date.parse(confirmBy);
    let interval;
    const timeout = setTimeout(() => {
      if (!Number.isFinite(deadline)) {
        setSecondsLeft(-1);
        return;
      }

      const hasServerSeconds =
        serverSecondsLeft !== null &&
        serverSecondsLeft !== undefined &&
        Number.isFinite(Number(serverSecondsLeft));
      const serverSeconds = Number(serverSecondsLeft);
      const now = Date.now();
      const serverNow = hasServerSeconds
        ? deadline - Math.max(0, serverSeconds) * 1000
        : now;
      const clockOffset = serverNow - now;
      const initialSeconds = Math.max(0, Math.ceil((deadline - (now + clockOffset)) / 1000));
      const startedAt = performance.now();
      const update = () => {
        const remaining = Math.max(0, initialSeconds - Math.floor((performance.now() - startedAt) / 1000));
        setSecondsLeft(remaining);
        if (remaining === 0) clearInterval(interval);
      };

      update();
      if (initialSeconds > 0) interval = setInterval(update, 1000);
    }, 0);

    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, [confirmBy, serverSecondsLeft]);

  if (String(order?.erp_status || order?.status || '').toLowerCase() !== 'new') return null;

  const pickupNames = new Set(
    (Array.isArray(order?.pickup_points) ? order.pickup_points : [])
      .map((point) => String(point?.name || '').trim())
      .filter(Boolean)
  );
  const matchingContacts = pickupNames.size
    ? SHOP_CONTACTS.filter((contact) => pickupNames.has(contact.branch))
    : [];
  const visibleContacts = matchingContacts.length ? matchingContacts : SHOP_CONTACTS;

  let countdown = 'Loading countdown…';
  if (secondsLeft === -1) countdown = 'Deadline unavailable';
  else if (secondsLeft === 0) countdown = 'Time is up';
  else if (secondsLeft !== null) {
    countdown = `${Math.floor(secondsLeft / 3600)}:${String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0')}:${String(secondsLeft % 60).padStart(2, '0')}`;
  }

  return (
    <section className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
      <p className="font-bold text-amber-900">
        Call a shop contact to confirm your order within {order.confirm_window_hours || 72} hours
      </p>
      <p className="mt-1 text-amber-800">
        Time remaining to confirm: <time dateTime={confirmBy || undefined}>{countdown}</time>
      </p>
      {secondsLeft === 0 && (
        <p className="mt-1 text-amber-800">The ERP will update the order status shortly. Refresh My Orders for the latest status.</p>
      )}
      <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {visibleContacts.map((contact) => (
          <li key={contact.phone}>
            <a
              href={`tel:${contact.phone}`}
              className="inline-flex items-center gap-2 font-medium text-[#1c2135] underline decoration-amber-400 underline-offset-2"
            >
              <Phone size={14} aria-hidden="true" />
              {contact.name}: {contact.phone} <span className="text-xs text-amber-800">({contact.branch})</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
