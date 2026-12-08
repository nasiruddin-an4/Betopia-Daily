'use client';

import { useEffect, useState } from 'react';
import { BadgeCheck, Clock3, Package, Rocket, ShoppingCart, Zap } from 'lucide-react';

const LAUNCH_AT = Date.parse('2026-12-12T00:00:00+06:00');
const COUNTDOWN_UNITS = [
  { key: 'days', label: 'Days', seconds: 86400 },
  { key: 'hours', label: 'Hours', seconds: 3600 },
  { key: 'minutes', label: 'Minutes', seconds: 60 },
  { key: 'seconds', label: 'Seconds', seconds: 1 },
];

function getCountdown(now) {
  let secondsLeft = Math.max(0, Math.floor((LAUNCH_AT - now) / 1000));

  return COUNTDOWN_UNITS.map(({ key, label, seconds }) => {
    const value = Math.floor(secondsLeft / seconds);
    secondsLeft %= seconds;
    return { key, label, value: String(value).padStart(2, '0') };
  });
}

const features = [
  {
    title: 'New Products',
    description: 'A wider and better selection',
    Icon: Package,
  },
  {
    title: 'Better Availability',
    description: 'Stocked and ready for you',
    Icon: BadgeCheck,
  },
  {
    title: 'Faster Access',
    description: 'Shop what you need, with ease',
    Icon: Zap,
  },
];

export default function InventoryLaunch() {
  const [countdown, setCountdown] = useState(null);

  useEffect(() => {
    const updateCountdown = () => setCountdown(getCountdown(Date.now()));
    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, []);

  const hasLaunched = countdown?.every(({ value }) => Number(value) === 0);

  return (
    <section className="relative isolate flex min-h-[calc(100svh-4rem)] flex-col overflow-hidden bg-[#101116] px-[6%] pb-8 pt-14 text-white sm:px-[9%] sm:pt-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_38%,rgba(255,104,0,0.22),transparent_35%),radial-gradient(ellipse_at_0%_5%,rgba(255,104,0,0.1),transparent_30%),linear-gradient(120deg,#101116,#191b28_65%,#17121a)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-[250px] top-[110px] -z-10 hidden h-[650px] w-[650px] rounded-full border border-orange-500/30 shadow-[0_0_80px_rgba(255,121,0,0.12)] sm:block"
      />
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-28 w-full"
        viewBox="0 0 1200 140"
        preserveAspectRatio="none"
      >
        <path d="M0 126C180 116 300 116 465 130s288 14 440 2 175-12 295-5" fill="none" stroke="#ff7900" strokeOpacity=".85" strokeWidth="2" />
        <path d="M0 126C180 116 300 116 465 130s288 14 440 2 175-12 295-5" fill="none" stroke="#ff7900" strokeOpacity=".2" strokeWidth="10" />
      </svg>

      <div className="relative z-10 max-w-[620px]">
        <div className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-orange-500/70 bg-orange-500/[0.08] px-5 py-2 text-sm font-semibold text-orange-200">
          <Rocket size={18} className="text-orange-400" aria-hidden="true" />
          Something new is on the way
        </div>

        <h1 className="text-4xl font-black leading-[1.03] tracking-[-0.055em] sm:text-5xl lg:text-[clamp(3.5rem,5.5vw,4.75rem)]">
          The New Inventory
          <span className="relative mt-1 block w-fit text-[#ff7900]">
            Is Coming Soon
            <svg
              aria-hidden="true"
              className="absolute -bottom-3 left-[14%] h-3 w-[38%]"
              viewBox="0 0 190 12"
              preserveAspectRatio="none"
            >
              <path d="M2 10C50 0 132 0 188 8" fill="none" stroke="#ff7900" strokeLinecap="round" strokeWidth="5" />
            </svg>
          </span>
        </h1>

        <p className="mt-8 max-w-[590px] text-base leading-7 text-[#c5c9d3] sm:text-lg">
          A fresh selection is on the way. The new inventory arrives on
          <strong className="block font-extrabold text-white">
            <time dateTime="2026-12-12">December 12, 2026.</time>
          </strong>
        </p>

        {!hasLaunched ? (
          <div className="mt-7">
            <div className="mb-4 flex items-center gap-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#aab0bd] sm:text-xs sm:tracking-[0.24em]">
              <Clock3 size={17} className="text-[#ff7900]" aria-hidden="true" />
              Countdown to launch · Bangladesh time
            </div>
            <div
              aria-label={countdown
                ? countdown.map(({ value, label }) => `${value} ${label}`).join(', ')
                : 'Countdown loading'}
              className="grid max-w-[492px] grid-cols-4 gap-3 sm:gap-4"
            >
              {(countdown || COUNTDOWN_UNITS.map(({ key, label }) => ({ key, label, value: '--' }))).map(({ key, label, value }, index) => (
                <div
                  key={key}
                  className={`rounded-2xl border bg-white/[0.06] px-2 py-4 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-xl sm:px-3 sm:py-4 ${
                    index === 0 ? 'border-orange-500/80' : 'border-white/15'
                  }`}
                >
                  <span aria-hidden="true" className="block text-3xl font-extrabold tabular-nums sm:text-[38px]">
                    {value}
                  </span>
                  <span aria-hidden="true" className="mt-1 block text-[10px] font-bold uppercase tracking-wider text-[#aab0bd] sm:text-[11px]">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="mt-8 text-xl font-bold text-[#ff7900]">We&apos;re Live!</p>
        )}
      </div>

      <div aria-hidden="true" className="absolute right-[11%] top-[19%] z-0 hidden w-[30%] max-w-[390px] flex-col items-center lg:flex">
        <div className="relative mb-5 grid h-[118px] w-[132px] -rotate-[5deg] place-items-center rounded-[24px] border-2 border-[#ff7900] bg-orange-500/10 text-orange-200 shadow-[0_0_45px_rgba(255,121,0,0.3)]">
          <ShoppingCart size={66} strokeWidth={1.35} />
          <span className="absolute -right-7 -top-5 h-8 w-1 rotate-[28deg] rounded-full bg-orange-300" />
          <span className="absolute -right-10 -top-1 h-5 w-1 -rotate-[10deg] rounded-full bg-orange-300" />
          <span className="absolute -right-3 -top-10 h-5 w-1 rotate-[48deg] rounded-full bg-orange-300" />
        </div>

        <div className="relative h-[225px] w-full [transform:perspective(850px)_rotateY(-8deg)]">
          <div className="absolute inset-y-2 left-0 right-[18%] flex items-center justify-center overflow-hidden rounded-l-md border border-[#d3a779] bg-gradient-to-br from-[#ffe3be] via-[#e5b981] to-[#c58a4c] shadow-[0_30px_70px_rgba(0,0,0,0.5)]">
            <span className="absolute inset-y-0 left-[31%] w-[20%] bg-gradient-to-r from-[#ff7900] to-[#d65b00]" />
            <span className="absolute inset-x-0 top-0 h-8 border-b border-black/10 bg-white/25" />
            <img src="/mainLogo.svg" alt="" className="relative z-10 h-9 w-auto" />
            <div className="absolute bottom-4 right-4 z-10 flex gap-1 text-black">
              <span className="grid h-6 w-6 place-items-center border-2 border-black"><Package size={15} /></span>
              <span className="grid h-6 w-6 place-items-center border-2 border-black text-[10px] font-black">↑</span>
              <span className="grid h-6 w-6 place-items-center border-2 border-black text-sm font-black">♻</span>
            </div>
          </div>
          <div className="absolute bottom-2 right-0 top-5 w-[20%] [clip-path:polygon(0_0,100%_8%,100%_91%,0_100%)] bg-gradient-to-br from-[#bd8247] to-[#8f5b2e]" />
          <div className="absolute left-0 right-[18%] top-0 h-8 [clip-path:polygon(0_0,82%_0,100%_100%,0_100%)] bg-gradient-to-r from-[#f7d8b2] to-[#e9bc83]" />
          <div className="absolute left-[31%] top-0 h-9 w-[20%] [clip-path:polygon(0_0,100%_0,100%_100%,0_86%)] bg-gradient-to-r from-[#ff7900] to-[#d65b00]" />
        </div>
      </div>

      <div className="relative z-10 mx-auto mt-14 grid w-full max-w-[850px] grid-cols-1 gap-5 sm:grid-cols-3 sm:gap-0">
        {features.map(({ title, description, Icon }, index) => (
          <div
            key={title}
            className={`flex items-center gap-4 sm:px-5 ${
              index > 0 ? 'sm:border-l sm:border-white/20' : 'sm:pl-0'
            }`}
          >
            <Icon size={34} strokeWidth={1.8} className="shrink-0 text-[#ff7900]" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-extrabold sm:text-base">{title}</h2>
              <p className="mt-1 text-xs leading-5 text-[#aab0bd]">{description}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
