import { useAccount, useDisconnect } from 'wagmi';
import { basescanAddressUrl } from '../config/contract';
import { shortenAddress } from '../lib/format';
import { Brand } from './Brand';
import { ArrowUpRightIcon, LogoutIcon, WalletIcon } from './Icons';

interface HeaderProps {
  isWrongNetwork: boolean;
  onConnect: () => void;
}

const NAV_LINKS = [
  { href: '#create', label: 'Create' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#capsules', label: 'My Capsules' },
  { href: '#faucet', label: 'Faucet' },
  { href: '#privacy', label: 'Privacy' },
];

export function Header({ isWrongNetwork, onConnect }: HeaderProps) {
  const { address, isConnected } = useAccount();
  const { disconnect } = useDisconnect();

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-ink-950/70 backdrop-blur-xl">
      <div className="container-page flex h-[72px] items-center justify-between gap-4">
        <Brand />

        <nav
          className="hidden items-center gap-5 text-[13px] font-medium text-slate-300 lg:flex"
          aria-label="Primary navigation"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg py-1 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-300/80"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <span className="hidden items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.035] px-3 py-1.5 text-xs font-medium text-slate-300 lg:inline-flex">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isWrongNetwork ? 'bg-amber-300' : 'bg-emerald-300'
              }`}
            />
            Base Sepolia
          </span>

          {isConnected && address ? (
            <>
              <a
                href={basescanAddressUrl(address)}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex items-center gap-2 rounded-2xl border border-white/[0.1] bg-white/[0.04] px-3.5 py-2.5 text-[13px] text-slate-200 transition hover:border-white/20 hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-300/80"
                title="View wallet on BaseScan"
              >
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span
                    className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-50 ${
                      isWrongNetwork ? 'bg-amber-300' : 'bg-emerald-300'
                    }`}
                  />
                  <span
                    className={`relative inline-flex h-2 w-2 rounded-full ${
                      isWrongNetwork ? 'bg-amber-300' : 'bg-emerald-300'
                    }`}
                  />
                </span>
                <span className="font-mono">{shortenAddress(address)}</span>
                <ArrowUpRightIcon className="h-3.5 w-3.5 text-slate-500 transition group-hover:text-slate-200" />
              </a>
              <button
                type="button"
                onClick={() => disconnect()}
                className="icon-button"
                aria-label="Disconnect wallet"
                title="Disconnect wallet"
              >
                <LogoutIcon className="h-4 w-4" />
              </button>
            </>
          ) : (
            <button type="button" onClick={onConnect} className="btn-primary px-4 py-2.5 text-[13px]">
              <WalletIcon className="h-4 w-4" />
              <span className="sm:hidden">Connect</span>
              <span className="hidden sm:inline">Connect Wallet</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
