import { ClockIcon, InfoIcon, LockIcon, SparklesIcon } from './Icons';

const STEPS = [
  {
    number: '01',
    title: 'Write & encrypt',
    description:
      'Name your capsule, write your message, and choose a passphrase. The message is encrypted in your browser before it leaves your device.',
  },
  {
    number: '02',
    title: 'Seal it on-chain',
    description:
      'Sign one transaction on Base Sepolia. Only the ciphertext and public metadata are stored. Add an optional ETH stake as a commitment device — or keep it stake-free.',
  },
  {
    number: '03',
    title: 'Open & decrypt in 2027',
    description:
      'At the unlock time, open the capsule on-chain to recover any stake, then enter the passphrase to decrypt the message locally.',
  },
];

export function HowItWorks() {
  return (
    <aside id="how-it-works" className="glass-panel scroll-mt-28 overflow-hidden p-6 sm:p-7">
      <div
        className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-amber-300/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-200/20 bg-amber-200/[0.08] text-amber-100">
            <SparklesIcon className="h-4 w-4" />
          </span>
          <p className="eyebrow text-amber-100/70">How it works</p>
        </div>

        <h3 className="mt-4 font-display text-2xl font-semibold tracking-tight text-white">
          Three steps to the future
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          No accounts, no custodian, no middleman. Just your wallet, a passphrase, and time.
        </p>

        <ol className="mt-7 space-y-5">
          {STEPS.map((step) => (
            <li key={step.number} className="flex gap-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-fuchsia-300/25 bg-gradient-to-br from-fuchsia-400/15 to-violet-500/10 font-display text-[11px] font-semibold tracking-wider text-fuchsia-100">
                {step.number}
              </span>
              <div className="pt-0.5">
                <h4 className="text-sm font-semibold text-white">{step.title}</h4>
                <p className="mt-1 text-[13px] leading-relaxed text-slate-400">
                  {step.description}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-7 grid grid-cols-3 gap-2 border-t border-white/[0.07] pt-5 text-center">
          <div>
            <ClockIcon className="mx-auto h-4 w-4 text-fuchsia-200/80" />
            <p className="mt-1.5 text-[11px] font-medium text-slate-300">Timestamp enforced</p>
          </div>
          <div>
            <LockIcon className="mx-auto h-4 w-4 text-fuchsia-200/80" />
            <p className="mt-1.5 text-[11px] font-medium text-slate-300">
              Encrypted client-side
            </p>
          </div>
          <div>
            <SparklesIcon className="mx-auto h-4 w-4 text-fuchsia-200/80" />
            <p className="mt-1.5 text-[11px] font-medium text-slate-300">Stake auto-returned</p>
          </div>
        </div>

        <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-200/[0.14] bg-amber-200/[0.045] px-4 py-3.5">
          <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-200/85" />
          <p className="text-xs leading-relaxed text-amber-50/70">
            <span className="font-semibold text-amber-100/90">Good to know:</span> your
            message is encrypted in this browser, but the capsule name, wallet address,
            unlock time, stake, and open status are public on-chain. There is no passphrase
            recovery. Never store passwords, seed phrases, or private keys.
          </p>
        </div>
      </div>
    </aside>
  );
}
