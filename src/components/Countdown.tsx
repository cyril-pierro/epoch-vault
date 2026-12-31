import { useNow } from '../hooks/useNow';
import { getNewYearCountdown, pad2 } from '../lib/time';
import { SparklesIcon } from './Icons';

/**
 * Live countdown to January 1, 2027 at 00:00:00 UTC.
 * The interval keeps ticking after the target passes, showing a completion state.
 */
export function NewYearCountdown() {
  const now = useNow(1000);
  const countdown = getNewYearCountdown(now);

  const units = [
    { label: 'Days', value: countdown.days },
    { label: 'Hours', value: countdown.hours },
    { label: 'Minutes', value: countdown.minutes },
    { label: 'Seconds', value: countdown.seconds },
  ];

  const accessibleLabel = countdown.isComplete
    ? 'Happy New Year 2027'
    : `${countdown.days} days, ${countdown.hours} hours, ${countdown.minutes} minutes, ${countdown.seconds} seconds until January 1, 2027 UTC`;

  return (
    <div>
      <div
        className="grid grid-cols-4 gap-2 sm:gap-3"
        role="timer"
        aria-label={accessibleLabel}
      >
        {units.map((unit) => (
          <div
            key={unit.label}
            className="rounded-2xl bg-gradient-to-b from-white/[0.16] via-white/[0.06] to-white/[0.02] p-px shadow-[0_18px_40px_-26px_rgba(0,0,0,0.9)]"
          >
            <div className="h-full rounded-[15px] bg-[#0c0820]/95 px-1 py-3 text-center sm:py-4">
              <span
                className="block bg-gradient-to-b from-white via-amber-50 to-amber-200 bg-clip-text font-display text-[1.7rem] font-semibold leading-none tracking-tight text-transparent tabular-nums min-[390px]:text-3xl sm:text-[2.5rem]"
                aria-hidden="true"
              >
                {pad2(unit.value)}
              </span>
              <span
                className="mt-2 block text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-400 sm:text-[10px] sm:tracking-[0.22em]"
                aria-hidden="true"
              >
                {unit.label}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 flex items-start gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-4 py-3.5">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300/25 to-fuchsia-400/20 text-amber-200">
          <SparklesIcon className="h-4 w-4" />
        </span>
        <p className="text-[13px] leading-relaxed text-slate-300">
          {countdown.isComplete
            ? 'The clock has struck. Happy New Year 2027 — time to open your capsules.'
            : 'One chapter closes and another begins. Every capsule becomes openable the moment the clock strikes midnight UTC.'}
        </p>
      </div>
    </div>
  );
}
