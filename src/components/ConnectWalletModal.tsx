import { useEffect, useRef, useState } from 'react';
import { useConnect } from 'wagmi';
import type { Connector } from 'wagmi';
import { BASE_SEPOLIA_CHAIN_ID } from '../config/constants';
import { getErrorMessage } from '../lib/errors';
import { LogoMark } from './Brand';
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  SpinnerIcon,
  WalletIcon,
  XIcon,
} from './Icons';

interface ConnectWalletModalProps {
  open: boolean;
  onClose: () => void;
}

type EthereumWindow = Window & {
  ethereum?: { isMetaMask?: boolean };
};

function getInjectedWallet() {
  if (typeof window === 'undefined') return { available: false, isMetaMask: false };
  const ethereum = (window as EthereumWindow).ethereum;
  return { available: Boolean(ethereum), isMetaMask: Boolean(ethereum?.isMetaMask) };
}

function connectorCopy(connector: Connector, injected: { available: boolean; isMetaMask: boolean }) {
  if (connector.type === 'coinbaseWallet') {
    return {
      title: 'Coinbase Wallet',
      description: 'Use the Coinbase Wallet app or browser extension.',
      available: true,
    };
  }

  const title = injected.available && injected.isMetaMask ? 'MetaMask' : 'Browser Wallet';
  return {
    title,
    description: injected.available
      ? 'MetaMask, Rabby, Brave, or any injected browser wallet.'
      : 'No browser wallet detected. Install MetaMask or use Coinbase Wallet.',
    available: injected.available,
  };
}

function ConnectorGlyph({ type }: { type: string }) {
  if (type === 'coinbaseWallet') {
    return (
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#1652F0] shadow-[0_10px_25px_-12px_rgba(22,82,240,0.9)]">
        <span className="flex h-5 w-5 items-center justify-center rounded-[5px] border-[3px] border-white">
          <span className="h-1 w-1 rounded-[1px] bg-white" />
        </span>
      </span>
    );
  }

  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-400 via-amber-300 to-fuchsia-500 text-ink-950 shadow-[0_10px_25px_-12px_rgba(251,146,60,0.9)]">
      <WalletIcon className="h-5 w-5" />
    </span>
  );
}

/**
 * Accessible wallet chooser for MetaMask/browser wallets and Coinbase Wallet.
 * The network switch itself is handled centrally by `useEnsureBaseSepolia`
 * as soon as the wallet connection lands on the wrong chain.
 */
export function ConnectWalletModal({ open, onClose }: ConnectWalletModalProps) {
  const { connectors, connectAsync, error: connectError, reset } = useConnect();
  const [pendingConnectorId, setPendingConnectorId] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const injected = getInjectedWallet();
  const walletConnectors = connectors.filter(
    (connector) => connector.type === 'injected' || connector.type === 'coinbaseWallet',
  );
  const errorMessage = localError ?? (connectError ? getErrorMessage(connectError) : null);
  const isConnecting = pendingConnectorId !== null;

  useEffect(() => {
    if (!open) return;

    setLocalError(null);
    reset();

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
        return;
      }

      if (event.key !== 'Tab' || !panelRef.current) return;

      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (!panelRef.current.contains(active)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open, onClose, reset]);

  if (!open) return null;

  async function handleConnect(connector: Connector) {
    if (isConnecting) return;

    setLocalError(null);
    setPendingConnectorId(connector.id);
    reset();

    try {
      await connectAsync({ connector });
      onClose();
    } catch (error) {
      setLocalError(getErrorMessage(error));
    } finally {
      setPendingConnectorId(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink-950/80 px-4 py-8 backdrop-blur-md animate-fade-in"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="connect-wallet-title"
        tabIndex={-1}
        className="relative w-full max-w-md rounded-[1.8rem] bg-gradient-to-b from-white/25 via-white/10 to-white/[0.04] p-px shadow-glow outline-none animate-modal-in"
      >
        <div className="relative overflow-hidden rounded-[calc(1.8rem-1px)] bg-[#0b071b] p-6 sm:p-7">
          <div
            className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-fuchsia-500/20 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 -left-16 h-48 w-48 rounded-full bg-violet-500/15 blur-3xl"
            aria-hidden="true"
          />

          <button
            type="button"
            onClick={onClose}
            className="icon-button absolute right-5 top-5 z-10"
            aria-label="Close connect wallet dialog"
          >
            <XIcon className="h-4 w-4" />
          </button>

          <div className="relative">
            <LogoMark className="h-12 w-12 rounded-2xl" />
            <p className="eyebrow mt-5">Step inside</p>
            <h2
              id="connect-wallet-title"
              className="mt-2 font-display text-2xl font-semibold tracking-tight text-white"
            >
              Connect your wallet
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Choose a wallet to create and open encrypted capsules on Base Sepolia. Your
              wallet will be asked to switch networks automatically if needed.
            </p>

            <div className="mt-6 space-y-3">
              {walletConnectors.map((connector) => {
                const copy = connectorCopy(connector, injected);
                const connecting = pendingConnectorId === connector.id;

                return (
                  <button
                    key={connector.id}
                    type="button"
                    onClick={() => handleConnect(connector)}
                    disabled={isConnecting || !copy.available}
                    className="group flex w-full items-center gap-4 rounded-2xl border border-white/[0.09] bg-white/[0.035] p-3.5 text-left transition duration-200 hover:border-fuchsia-300/35 hover:bg-white/[0.065] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-300/80 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:border-white/[0.09] disabled:hover:bg-white/[0.035]"
                    aria-busy={connecting}
                  >
                    <ConnectorGlyph type={connector.type} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="font-semibold text-white">{copy.title}</span>
                        {connector.type === 'coinbaseWallet' && (
                          <span className="rounded-full border border-sky-300/20 bg-sky-400/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-sky-200">
                            Mobile ready
                          </span>
                        )}
                      </span>
                      <span className="mt-1 block text-xs leading-relaxed text-slate-400">
                        {copy.description}
                      </span>
                    </span>
                    {connecting ? (
                      <SpinnerIcon className="h-4 w-4 shrink-0 text-fuchsia-200" />
                    ) : copy.available ? (
                      <ArrowRightIcon className="h-4 w-4 shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-white" />
                    ) : (
                      <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                        Missing
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {!injected.available && (
              <p className="mt-3 text-xs leading-relaxed text-slate-500">
                Using MetaMask?{' '}
                <a
                  href="https://metamask.io/download/"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-fuchsia-200 underline decoration-fuchsia-300/40 underline-offset-4 transition hover:text-white"
                >
                  Install the browser extension
                </a>{' '}
                or connect with Coinbase Wallet above.
              </p>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-2xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-3 text-[13px] leading-relaxed text-rose-100"
              >
                <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="mt-6 flex items-center justify-center gap-2 border-t border-white/[0.07] pt-4 text-[11px] text-slate-500">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" aria-hidden="true" />
              Base Sepolia testnet · Chain ID {BASE_SEPOLIA_CHAIN_ID} · No real funds
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
