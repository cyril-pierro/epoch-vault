import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useWaitForTransactionReceipt, useWriteContract } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import {
  CONTRACT_ADDRESS,
  basescanTxUrl,
  newYearTimeCapsuleAbi,
  type Capsule,
} from '../config/contract';
import { getErrorMessage } from '../lib/errors';
import { formatEth } from '../lib/format';
import {
  formatCompactCountdown,
  formatLocalDateTime,
  getCountdown,
  unlockTimeToMs,
} from '../lib/time';
import {
  AlertTriangleIcon,
  ArrowUpRightIcon,
  CalendarIcon,
  CheckCircleIcon,
  EthereumIcon,
  KeyIcon,
  LockIcon,
  LockOpenIcon,
  QuoteIcon,
  SpinnerIcon,
} from './Icons';

interface CapsuleCardProps {
  capsule: Capsule;
  now: number;
  canTransact: boolean;
  index: number;
}

/**
 * One capsule in the dashboard.
 *
 * The message is never rendered into the DOM while the capsule is locked; locked
 * cards show blurred placeholder bars and an overlay instead. (Remember that the
 * plaintext still exists on-chain — this is interface-level hiding, not encryption.)
 */
export function CapsuleCard({ capsule, now, canTransact, index }: CapsuleCardProps) {
  const queryClient = useQueryClient();
  const [localError, setLocalError] = useState<string | null>(null);
  const processedHashRef = useRef<string | null>(null);

  const {
    writeContract,
    data: hash,
    error: writeError,
    isPending,
    reset: resetWrite,
  } = useWriteContract();

  const {
    error: receiptError,
    isLoading: isConfirming,
    isSuccess,
  } = useWaitForTransactionReceipt({ hash, chainId: baseSepolia.id });

  const unlockMs = unlockTimeToMs(capsule.unlockTime);
  const unlockSeconds = Math.floor(unlockMs / 1000);
  const countdown = getCountdown(unlockMs, now);
  const isTimeReached = now >= unlockMs;

  // `isSuccess` flips as soon as the receipt confirms, so reveal immediately
  // rather than waiting for the dashboard query to refetch.
  const isOpened = capsule.isOpened || isSuccess;
  const hasStake = capsule.stakedAmount > 0n;
  const stakeLabel = `${formatEth(capsule.stakedAmount)} ETH`;
  const busy = isPending || isConfirming;

  useEffect(() => {
    if (!isSuccess || !hash || processedHashRef.current === hash) return;
    processedHashRef.current = hash;
    setLocalError(null);
    void queryClient.invalidateQueries({ queryKey: ['readContract'] });
  }, [hash, isSuccess, queryClient]);

  function handleOpen() {
    if (!canTransact || !isTimeReached || isOpened || busy) return;

    setLocalError(null);
    resetWrite();
    try {
      writeContract({
        address: CONTRACT_ADDRESS,
        abi: newYearTimeCapsuleAbi,
        functionName: 'openCapsule',
        args: [capsule.id],
        chainId: baseSepolia.id,
      });
    } catch (error) {
      setLocalError(getErrorMessage(error));
    }
  }

  const errorMessage =
    localError ??
    (writeError
      ? getErrorMessage(writeError)
      : receiptError
        ? getErrorMessage(receiptError)
        : null);

  const status = isOpened
    ? {
        label: 'Opened',
        className: 'border-emerald-300/25 bg-emerald-400/10 text-emerald-200',
        Icon: CheckCircleIcon,
      }
    : isTimeReached
      ? {
          label: 'Ready to open',
          className: 'border-amber-200/30 bg-amber-200/10 text-amber-100',
          Icon: KeyIcon,
        }
      : {
          label: 'Locked',
          className: 'border-white/[0.09] bg-white/[0.04] text-slate-300',
          Icon: LockIcon,
        };

  const StatusIcon = status.Icon;
  const capsuleNumber = capsule.id.toString().padStart(4, '0');
  const unlockLabel = formatLocalDateTime(unlockSeconds, { seconds: false });
  const unlockLabelWithSeconds = formatLocalDateTime(unlockSeconds);

  const cardTone = isOpened
    ? 'border-emerald-300/20'
    : isTimeReached
      ? 'border-amber-200/25 shadow-[0_30px_80px_-42px_rgba(246,207,122,0.45)]'
      : 'border-white/[0.09] hover:border-fuchsia-300/25';

  const topLine = isOpened
    ? 'via-emerald-300/60'
    : isTimeReached
      ? 'via-amber-200/70'
      : 'via-fuchsia-300/50';

  return (
    <article
      className={`relative flex animate-rise flex-col overflow-hidden rounded-[1.75rem] border bg-white/[0.035] p-5 shadow-card backdrop-blur-xl transition duration-300 sm:p-6 ${cardTone}`}
      style={{ animationDelay: `${Math.min(index, 6) * 70}ms` }}
    >
      <div
        className={`pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent to-transparent ${topLine}`}
        aria-hidden="true"
      />
      <div
        className={`pointer-events-none absolute -right-20 -top-24 h-48 w-48 rounded-full blur-3xl ${
          isOpened ? 'bg-emerald-400/10' : isTimeReached ? 'bg-amber-300/10' : 'bg-violet-500/10'
        }`}
        aria-hidden="true"
      />

      <header className="relative">
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
            Capsule #{capsuleNumber}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${status.className}`}
          >
            <StatusIcon className="h-3 w-3" />
            {status.label}
          </span>
        </div>

        <h3 className="mt-4 break-words font-display text-xl font-semibold leading-snug tracking-tight text-white sm:text-[1.35rem]">
          {capsule.name}
        </h3>

        <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <CalendarIcon className="h-3.5 w-3.5 text-fuchsia-200/70" />
            <span>{unlockLabel}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <EthereumIcon className="h-3.5 w-3.5 text-amber-200/80" />
            <span className="font-mono">{hasStake ? stakeLabel : 'No stake'}</span>
          </span>
        </div>
      </header>

      <div className="relative mt-5 flex-1">
        {isOpened ? (
          <div className="relative flex h-full min-h-[180px] flex-col overflow-hidden rounded-2xl border border-emerald-300/[0.14] bg-gradient-to-br from-emerald-400/[0.06] via-black/20 to-black/25 p-5">
            <QuoteIcon
              className="absolute right-4 top-4 h-9 w-9 text-emerald-200/[0.12]"
              aria-hidden="true"
            />
            <p className="relative whitespace-pre-wrap break-words pr-5 text-[15px] leading-7 text-slate-100">
              {capsule.message}
            </p>
          </div>
        ) : (
          <div
            role="group"
            aria-label={
              isTimeReached
                ? 'Locked message. The unlock time has passed; open the capsule to reveal it.'
                : `Locked message. Unlocks in ${formatCompactCountdown(countdown)}.`
            }
            className="relative min-h-[198px] overflow-hidden rounded-2xl border border-white/[0.07] bg-black/25 p-5"
          >
            <div className="select-none space-y-3.5 opacity-50 blur-[6px]" aria-hidden="true">
              <div className="h-2.5 w-11/12 rounded-full bg-gradient-to-r from-fuchsia-300/70 via-violet-300/45 to-transparent" />
              <div className="h-2.5 w-full rounded-full bg-gradient-to-r from-violet-300/60 via-fuchsia-300/35 to-transparent" />
              <div className="h-2.5 w-9/12 rounded-full bg-gradient-to-r from-rose-300/55 via-violet-300/35 to-transparent" />
              <div className="h-2.5 w-10/12 rounded-full bg-gradient-to-r from-amber-200/55 via-fuchsia-300/30 to-transparent" />
              <div className="h-2.5 w-6/12 rounded-full bg-gradient-to-r from-fuchsia-300/55 via-violet-300/30 to-transparent" />
              <div className="h-2.5 w-8/12 rounded-full bg-gradient-to-r from-violet-300/50 via-rose-300/30 to-transparent" />
            </div>

            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-[#080515]/55 px-5 text-center backdrop-blur-[2px]">
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${
                  isTimeReached
                    ? 'border-amber-200/30 bg-amber-200/10 text-amber-100'
                    : 'border-white/[0.1] bg-white/[0.05] text-slate-200'
                }`}
              >
                {isTimeReached ? (
                  <LockOpenIcon className="h-5 w-5" />
                ) : (
                  <LockIcon className="h-5 w-5" />
                )}
              </span>

              {isTimeReached ? (
                <>
                  <p className="mt-1.5 font-display text-base font-semibold text-amber-100">
                    Ready to open
                  </p>
                  <p className="max-w-[240px] text-xs leading-relaxed text-slate-300/80">
                    The unlock time has passed. Open the capsule to reveal your message.
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">
                    Unlocks in
                  </p>
                  <p className="font-mono text-base font-semibold tabular-nums text-white sm:text-lg">
                    {formatCompactCountdown(countdown)}
                  </p>
                  <p className="max-w-[250px] text-[11px] leading-relaxed text-slate-400">
                    Sealed until {unlockLabelWithSeconds}.
                  </p>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <footer className="relative mt-5">
        {isOpened ? (
          <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-300/15 bg-emerald-400/[0.07] px-4 py-3">
            <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
            <div className="min-w-0 text-[13px] leading-relaxed">
              <p className="font-medium text-emerald-100">Capsule opened</p>
              <p className="mt-0.5 text-xs text-emerald-50/65">
                {hasStake
                  ? `${stakeLabel} returned to your wallet in the same transaction.`
                  : 'No stake was attached. Your message is now revealed.'}
              </p>
              {isSuccess && hash && (
                <a
                  href={basescanTxUrl(hash)}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-100 underline decoration-emerald-300/40 underline-offset-4 transition hover:text-white"
                >
                  View transaction
                  <ArrowUpRightIcon className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={handleOpen}
              disabled={!isTimeReached || !canTransact || busy}
              className={
                isTimeReached && canTransact
                  ? 'btn-primary w-full'
                  : 'inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.035] px-5 py-3.5 text-sm font-semibold text-slate-400'
              }
            >
              {busy ? (
                <SpinnerIcon className="h-4 w-4" />
              ) : isTimeReached ? (
                <KeyIcon className="h-4 w-4" />
              ) : (
                <LockIcon className="h-4 w-4" />
              )}
              {isPending
                ? 'Confirm in your wallet...'
                : isConfirming
                  ? 'Opening on Base Sepolia...'
                  : 'Unlock & Claim Stake'}
            </button>

            <p className="mt-2.5 text-center text-[11px] leading-relaxed text-slate-500">
              {isTimeReached
                ? hasStake
                  ? `Opens the capsule and returns ${stakeLabel} to your wallet.`
                  : 'No stake attached — opening simply reveals your message.'
                : `Unlocks in ${formatCompactCountdown(countdown)}.`}
            </p>

            {isConfirming && hash && (
              <p className="mt-2 text-center text-xs leading-relaxed text-fuchsia-200/80">
                Transaction submitted. Waiting for confirmation.{' '}
                <a
                  href={basescanTxUrl(hash)}
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-fuchsia-300/40 underline-offset-4 transition hover:text-white"
                >
                  View on BaseScan
                </a>
              </p>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-rose-100"
              >
                <AlertTriangleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-300" />
                <span>{errorMessage}</span>
              </div>
            )}
          </>
        )}
      </footer>
    </article>
  );
}
