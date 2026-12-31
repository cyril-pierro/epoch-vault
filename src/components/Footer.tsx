import { BASESCAN_URL, BASE_SEPOLIA_CHAIN_ID } from '../config/constants';
import { Brand } from './Brand';
import { ArrowUpRightIcon, InfoIcon } from './Icons';

const EXPLORE_LINKS = [
  { href: '#create', label: 'Create a capsule' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#capsules', label: 'My capsules' },
  { href: '#faucet', label: 'Test ETH faucet' },
  { href: '#privacy', label: 'Privacy & FAQ' },
];

const NETWORK_LINKS = [
  { href: BASESCAN_URL, label: 'BaseScan explorer', external: true },
  {
    href: 'https://docs.base.org/tools/network-faucets',
    label: 'Base Sepolia faucets',
    external: true,
  },
];

export function Footer() {
  return (
    <footer className="relative border-t border-white/[0.06] bg-black/25">
      <div className="container-page py-12">
        <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <Brand />
            <p className="mt-4 text-sm leading-relaxed text-slate-500">
              A private ritual for the turn of the year. Encrypt a message with your own
              passphrase, anchor the ciphertext on Base Sepolia, and decrypt it when 2028
              arrives.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-[11px] text-slate-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" aria-hidden="true" />
              Base Sepolia · Chain ID {BASE_SEPOLIA_CHAIN_ID}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:gap-16">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                Explore
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
                {EXPLORE_LINKS.map((link) => (
                  <li key={link.href}>
                    <a href={link.href} className="transition hover:text-white">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                Network
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
                {NETWORK_LINKS.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      target={link.external ? '_blank' : undefined}
                      rel={link.external ? 'noreferrer' : undefined}
                      className="inline-flex items-center gap-1 transition hover:text-white"
                    >
                      {link.label}
                      {link.external && <ArrowUpRightIcon className="h-3 w-3" />}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/[0.06] pt-6 text-[11px] leading-relaxed text-slate-600 lg:flex-row lg:items-center lg:justify-between">
          <p>
            New Year Time Capsule · Testnet project · No real funds · No passphrase recovery.
          </p>
          <p className="inline-flex items-start gap-1.5">
            <InfoIcon className="mt-px h-3.5 w-3.5 shrink-0" />
            Messages are encrypted client-side. Names, unlock times, stakes, and wallet
            addresses are public on-chain.
          </p>
        </div>
      </div>
    </footer>
  );
}
