import { useEffect, useState } from 'react';
import { useAccount, useDisconnect } from 'wagmi';
import { basescanAddressUrl } from '../config/contract';
import { shortenAddress } from '../lib/format';
import { Brand } from './Brand';
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  LogoutIcon,
  MenuIcon,
  WalletIcon,
  XIcon,
} from './Icons';

interface HeaderProps {
  isWrongNetwork: boolean;
  onConnect: () => void;
}

const NAV_LINKS = [
  { href: '#create', label: 'Create' },
  { href: '#capsules', label: 'My capsules' },
  { href: '#faucet', label: 'Test ETH' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#privacy', label: 'Privacy' },
];

export function Header({ isWrongNetwork, onConnect }: HeaderProps) {
  const { address, isConnected } = useAccount();
  const { disconnect } = useDisconnect();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileNavOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileNavOpen]);

  useEffect(() => {
    const desktopQuery = window.matchMedia('(min-width: 768px)');
    const handleDesktopChange = (event: MediaQueryListEvent) => {
      if (event.matches) setMobileNavOpen(false);
    };
    desktopQuery.addEventListener('change', handleDesktopChange);
    return () => desktopQuery.removeEventListener('change', handleDesktopChange);
  }, []);

  const statusColor = isWrongNetwork ? 'bg-amber-300' : 'bg-emerald-300';

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-ink-950/70 backdrop-blur-xl">
      <div className="container-page flex h-[72px] items-center justify-between gap-2">
        <div onClick={() => setMobileNavOpen(false)}>
          <Brand />
        </div>

        <nav
          className="hidden items-center gap-3 text-xs font-medium text-slate-300 md:flex lg:gap-6 lg:text-[13px]"
          aria-label="Primary navigation"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap rounded-lg py-1 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-300/80"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <span className="hidden items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.035] px-3 py-1.5 text-xs font-medium text-slate-300 lg:inline-flex">
            <span className={`h-1.5 w-1.5 rounded-full ${statusColor}`} />
            Base Sepolia
          </span>

          {isConnected && address ? (
            <>
              <a
                href={basescanAddressUrl(address)}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex items-center gap-1.5 rounded-2xl border border-white/[0.1] bg-white/[0.04] px-2.5 py-2.5 text-[13px] text-slate-200 transition hover:border-white/20 hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-300/80 lg:gap-2 lg:px-3.5"
                title="View wallet on BaseScan"
              >
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span
                    className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-50 ${statusColor}`}
                  />
                  <span className={`relative inline-flex h-2 w-2 rounded-full ${statusColor}`} />
                </span>
                <span className="font-mono">{shortenAddress(address)}</span>
                <ArrowUpRightIcon className="h-3.5 w-3.5 text-slate-500 transition group-hover:text-slate-200" />
              </a>
              <button
                type="button"
                onClick={() => disconnect()}
                className="icon-button h-9 w-9 lg:h-10 lg:w-10"
                aria-label="Disconnect wallet"
                title="Disconnect wallet"
              >
                <LogoutIcon className="h-4 w-4" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onConnect}
              className="btn-primary px-3.5 py-2.5 text-[13px] sm:px-4"
            >
              <WalletIcon className="h-4 w-4" />
              <span className="sm:hidden">Connect</span>
              <span className="hidden sm:inline">Connect Wallet</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileNavOpen((open) => !open)}
            className="icon-button h-9 w-9 md:hidden"
            aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileNavOpen}
            aria-controls="mobile-navigation"
          >
            {mobileNavOpen ? <XIcon className="h-4 w-4" /> : <MenuIcon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileNavOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="border-t border-white/[0.06] bg-ink-950/95 md:hidden"
        >
          <div className="container-page py-3">
            <ul className="grid gap-1">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={() => setMobileNavOpen(false)}
                    className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/[0.05] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-300/80"
                  >
                    {link.label}
                    <ArrowRightIcon className="h-3.5 w-3.5 text-slate-500" />
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2.5 text-xs text-slate-400">
              <span className={`h-1.5 w-1.5 rounded-full ${statusColor}`} aria-hidden="true" />
              Base Sepolia · Chain ID 84532
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
