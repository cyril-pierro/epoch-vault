import { getErrorMessage } from '../lib/errors';
import { AlertTriangleIcon, RefreshIcon, SpinnerIcon } from './Icons';

/** Shown while VITE_CONTRACT_ADDRESS is missing or invalid. */
export function ConfigBanner() {
  return (
    <div className="border-b border-amber-300/15 bg-amber-300/[0.06]">
      <div className="container-page flex items-start gap-3 py-3 text-[13px] leading-relaxed text-amber-50/90">
        <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" />
        <p>
          <span className="font-semibold text-amber-100">Contract address not configured.</span>{' '}
          Deploy <code className="font-mono text-amber-100">NewYearTimeCapsule</code>, add{' '}
          <code className="font-mono text-amber-100">VITE_CONTRACT_ADDRESS</code> to{' '}
          <code className="font-mono text-amber-100">.env</code>, then restart the dev server.
        </p>
      </div>
    </div>
  );
}

interface NetworkBannerProps {
  isSwitching: boolean;
  error: unknown;
  onSwitch: () => void;
}

/** Shown when a connected wallet is on any chain other than Base Sepolia. */
export function NetworkBanner({ isSwitching, error, onSwitch }: NetworkBannerProps) {
  const message = error ? getErrorMessage(error) : null;

  return (
    <div className="border-b border-amber-300/20 bg-amber-400/[0.08]">
      <div className="container-page flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" />
          <p className="text-[13px] leading-relaxed text-amber-50/90">
            <span className="font-semibold text-amber-100">Wrong network.</span> This app runs
            on Base Sepolia (Chain ID 84532). Switch networks to create, open, or decrypt
            capsules.
          </p>
        </div>
        <button
          type="button"
          onClick={onSwitch}
          disabled={isSwitching}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-amber-200/25 bg-amber-200/10 px-3.5 py-2 text-xs font-semibold text-amber-50 transition hover:bg-amber-200/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/80 disabled:pointer-events-none disabled:opacity-60"
        >
          {isSwitching ? (
            <SpinnerIcon className="h-3.5 w-3.5" />
          ) : (
            <RefreshIcon className="h-3.5 w-3.5" />
          )}
          {isSwitching ? 'Check your wallet' : 'Switch to Base Sepolia'}
        </button>
      </div>
      {message && (
        <div className="container-page pb-3 text-xs leading-relaxed text-rose-200">{message}</div>
      )}
    </div>
  );
}
