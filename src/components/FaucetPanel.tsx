import { useEffect, useRef, useState } from 'react';
import { useAccount, useBalance } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { BASE_SEPOLIA_CHAIN_ID, FAUCET_LINKS } from '../config/constants';
import { formatEth } from '../lib/format';
import {
  AlertTriangleIcon,
  ArrowUpRightIcon,
  CheckIcon,
  EthereumIcon,
  RefreshIcon,
  SpinnerIcon,
  WalletIcon,
} from './Icons';

interface FaucetPanelProps {
  onRequestConnect: () => void;
}

/** Base Sepolia test ETH balance, address copy helper, and external faucet links. */
export function FaucetPanel({ onRequestConnect }: FaucetPanelProps) {
  const { address, isConnected, chainId } = useAccount();
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const copiedTimeoutRef = useRef<number | null>(null);

  const enabled = Boolean(isConnected && address);
  const {
    data: balance,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useBalance({
    address,
    chainId: baseSepolia.id,
    query: {
      enabled,
      refetchInterval: 15_000,
    },
  });

  useEffect(
    () => () => {
      if (copiedTimeoutRef.current !== null) {
        window.clearTimeout(copiedTimeoutRef.current);
      }
    },
    [],
  );

  const isCorrectNetwork = chainId === BASE_SEPOLIA_CHAIN_ID;
  const balanceValue = balance?.value;
  const balanceLabel =
    balanceValue !== undefined ? `${formatEth(balanceValue, 5)} ETH` : 'Unavailable';
  const isBalanceZero = balanceValue === 0n;

  async function handleCopyAddress() {
    if (!address) return;
    setCopyError(null);
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      if (copiedTimeoutRef.current !== null) {
        window.clearTimeout(copiedTimeoutRef.current);
      }
      copiedTimeoutRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError('Could not copy automatically. Select the address below and copy it manually.');
    }
  }

  return (
    <section id="faucet" className="container-page scroll-mt-24 pb-10 sm:pb-14">
      <div className="glass-panel overflow-hidden p-5 sm:p-7">
        <div
          className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-amber-300/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative grid gap-7 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-9">
          <div>
            <p className="eyebrow text-amber-100/70">Test ETH</p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Free Base Sepolia ETH for gas &amp; stakes
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-400">
              Base Sepolia is a testnet, so ETH has no real value. Grab some from a faucet to
              cover gas and any optional stake. Never send real funds.
            </p>

            <div className="mt-5 rounded-2xl border border-white/[0.08] bg-black/20 p-4">
              {isConnected && address ? (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                        Wallet balance on Base Sepolia
                      </p>
                      {isLoading ? (
                        <div className="skeleton mt-2 h-8 w-32" aria-hidden="true" />
                      ) : isError ? (
                        <p className="mt-1 flex items-center gap-2 text-sm font-medium text-rose-200">
                          <AlertTriangleIcon className="h-4 w-4" />
                          Could not read balance
                        </p>
                      ) : (
                        <p className="mt-1 inline-flex items-center gap-2 font-display text-2xl font-semibold tracking-tight text-white">
                          <EthereumIcon className="h-5 w-5 text-amber-200/80" />
                          {balanceLabel}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => void refetch()}
                      disabled={isFetching}
                      className="btn-secondary px-3 py-2 text-[11px]"
                      aria-label="Refresh Base Sepolia balance"
                    >
                      {isFetching ? (
                        <SpinnerIcon className="h-3.5 w-3.5" />
                      ) : (
                        <RefreshIcon className="h-3.5 w-3.5" />
                      )}
                      {isFetching ? 'Checking...' : 'Refresh'}
                    </button>
                  </div>

                  {isBalanceZero && !isError && (
                    <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200/20 bg-amber-200/[0.07] px-3.5 py-2.5 text-xs leading-relaxed text-amber-50/90">
                      <AlertTriangleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-200" />
                      Your wallet is empty on Base Sepolia. Claim test ETH from a faucet before
                      creating a capsule or adding a stake.
                    </p>
                  )}

                  {!isCorrectNetwork && (
                    <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
                      Your wallet is connected to another network. This balance is read from
                      Base Sepolia; switch networks before transacting.
                    </p>
                  )}

                  <div className="mt-4 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                        Your wallet address
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopyAddress()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.09] bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition hover:border-white/20 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-300/80"
                      >
                        {copied ? (
                          <CheckIcon className="h-3 w-3 text-emerald-300" />
                        ) : null}
                        {copied ? 'Copied' : 'Copy address'}
                      </button>
                    </div>
                    <code className="mt-1.5 block break-all font-mono text-[11px] leading-relaxed text-slate-300">
                      {address}
                    </code>
                    {copyError && (
                      <p role="alert" className="mt-2 text-[11px] leading-relaxed text-rose-200">
                        {copyError}
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-white">Connect to check your balance</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      You can copy your wallet address from your wallet app for the faucets
                      below. Connect here to see your Base Sepolia balance.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onRequestConnect}
                    className="btn-secondary shrink-0 px-4 py-2.5 text-xs"
                  >
                    <WalletIcon className="h-3.5 w-3.5" />
                    Connect wallet
                  </button>
                </div>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="eyebrow text-fuchsia-200/70">Faucet links</p>
                <h3 className="mt-2 font-display text-xl font-semibold tracking-tight text-white">
                  Pick a Base Sepolia faucet
                </h3>
              </div>
              <span className="hidden shrink-0 rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 sm:inline-flex">
                External
              </span>
            </div>

            <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {FAUCET_LINKS.map((faucet) => (
                <li key={faucet.url}>
                  <a
                    href={faucet.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex h-full items-start justify-between gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5 transition duration-200 hover:border-fuchsia-300/30 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-300/80"
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-white transition group-hover:text-fuchsia-100">
                        {faucet.label}
                      </span>
                      <span className="mt-1 block text-xs leading-relaxed text-slate-400">
                        {faucet.note}
                      </span>
                    </span>
                    <ArrowUpRightIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500 transition group-hover:text-fuchsia-200" />
                  </a>
                </li>
              ))}
            </ul>

            <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
              Faucet availability and cooldowns change. If one is empty, try another. Never
              enter a seed phrase or private key into a faucet or any site.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
