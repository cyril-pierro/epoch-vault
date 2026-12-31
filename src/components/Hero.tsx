import { NewYearCountdown } from './Countdown';
import {
  ArrowRightIcon,
  FireworkBurst,
  KeyIcon,
  LockIcon,
  ShieldCheckIcon,
  EthereumIcon,
} from './Icons';

const TRUST_POINTS = [
  { icon: ShieldCheckIcon, label: 'Non-custodial' },
  { icon: LockIcon, label: 'Encrypted in your browser' },
  { icon: KeyIcon, label: 'Creator-only open' },
  { icon: EthereumIcon, label: 'Stake returned on unlock' },
];

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden pb-16 pt-12 sm:pb-20 sm:pt-16 lg:pb-28 lg:pt-24">
      <div className="container-page grid items-center gap-14 lg:grid-cols-[1.06fr_0.94fr] lg:gap-12">
        <div className="relative z-10">
          <div className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-full border border-white/[0.1] bg-white/[0.04] px-3.5 py-1.5 text-[11px] font-medium text-slate-300 backdrop-blur">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-300" />
            </span>
            <span>Live on Base Sepolia</span>
            <span className="text-slate-600" aria-hidden="true">
              /
            </span>
            <span className="text-fuchsia-200/90">New Year 2028</span>
          </div>

          <h1 className="mt-6 font-display text-[2.6rem] font-semibold leading-[1.04] tracking-[-0.045em] text-white sm:text-6xl lg:text-[4.15rem]">
            Seal a private message
            <span className="mt-1 block text-gradient-hero">to your future self.</span>
          </h1>

          <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-slate-300/90 sm:text-lg">
            Write down the goal, prediction, or promise you want to remember. Encrypt it in
            your browser with your own passphrase, lock the ciphertext on-chain with an
            optional testnet ETH stake, and decrypt it when 2028 arrives.
          </p>

          <div className="mt-8 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap">
            <a href="#create" className="btn-primary">
              Create your capsule
              <ArrowRightIcon className="h-4 w-4" />
            </a>
            <a href="#capsules" className="btn-secondary">
              View my capsules
            </a>
          </div>

          <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-[13px] text-slate-400">
            {TRUST_POINTS.map(({ icon: Icon, label }) => (
              <li key={label} className="inline-flex items-center gap-2">
                <Icon className="h-4 w-4 text-fuchsia-200/80" />
                {label}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mx-auto w-full max-w-[520px] lg:max-w-none">
          <div
            className="absolute -inset-8 rounded-[3rem] bg-gradient-to-br from-fuchsia-500/25 via-violet-500/10 to-amber-300/20 blur-3xl"
            aria-hidden="true"
          />

          <div className="glass-panel overflow-hidden p-5 sm:p-8">
            <div
              className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-fuchsia-500/20 blur-3xl"
              aria-hidden="true"
            />
            <FireworkBurst className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 animate-spin-slow text-fuchsia-300/20" />
            <FireworkBurst className="pointer-events-none absolute -bottom-16 -left-14 h-36 w-36 animate-float text-amber-200/[0.13]" />
            <span
              className="pointer-events-none absolute -bottom-8 -right-2 select-none font-display text-[7rem] font-bold leading-none tracking-tighter text-white/[0.035] sm:text-[8.5rem]"
              aria-hidden="true"
            >
              2028
            </span>

            <div className="relative">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="eyebrow">Countdown to</p>
                  <h2 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-white">
                    New Year 2028
                  </h2>
                </div>
                <span className="inline-flex items-center gap-2 rounded-full border border-amber-200/20 bg-amber-200/[0.08] px-3 py-1.5 text-[11px] font-semibold tracking-wide text-amber-100">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-200" aria-hidden="true" />
                  Jan 1 · 00:00 UTC
                </span>
              </div>

              <div className="mt-7">
                <NewYearCountdown />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
